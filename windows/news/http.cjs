'use strict';
const https = require('node:https');
const dns = require('node:dns/promises');
const net = require('node:net');

function publicV4(ip) {
    if (!net.isIPv4(ip)) return false;
    const [a,b,c] = ip.split('.').map(Number);
    return a > 0 && a < 224 && a !== 10 && a !== 127 &&
        !(a===100 && b>=64 && b<=127) && !(a===169 && b===254) && !(a===172 && b>=16 && b<=31) &&
        !(a===192 && (b===168 || (b===0 && (c===0 || c===2)) || (b===88 && c===99))) &&
        !(a===198 && (b===18 || b===19 || (b===51 && c===100))) && !(a===203 && b===0 && c===113);
}
function allowedURL(input, hosts) {
    const raw = String(input);
    const u = new URL(raw);
    const rawPath = raw.match(/^https:\/\/[^/?#]+([^?#]*)/i)?.[1] || '';
    let decoded = rawPath;
    for (let i=0; i<4; i++) {
        if (/(?:^|\/)\.{1,2}(?:\/|$)|[\\\x00-\x1f]|%(?:2f|5c)/i.test(decoded)) throw Error('Đường dẫn nguồn bị từ chối.');
        if (!/%[0-9a-f]{2}/i.test(decoded)) break;
        decoded = decodeURIComponent(decoded);
    }
    if (u.protocol!=='https:' || !hosts.includes(u.hostname) || u.port || u.username || u.password || u.hash ||
        raw.length>2048 || /[\\\x00-\x1f]/.test(raw) || /%[0-9a-f]{2}/i.test(decoded)) throw Error('Máy chủ hoặc đường dẫn nguồn bị từ chối.');
    return u;
}

async function get(input, { hosts, maxBytes = 512 * 1024, timeout = 9000, types = [], headers = {} } = {}) {
    const url = allowedURL(input, hosts);
    const signal = AbortSignal.timeout(timeout);
    const addresses = await new Promise((resolve, reject) => {
        const abort = () => reject(Error('DNS nguồn quá hạn.'));
        signal.addEventListener('abort', abort, {once:true});
        dns.lookup(url.hostname,{all:true,family:4}).then(resolve,reject).finally(() => signal.removeEventListener('abort',abort));
    });
    if (!addresses.length || addresses.some(row => !publicV4(row.address))) throw Error('DNS trả địa chỉ không công khai.');
    return new Promise((resolve,reject) => {
        const request = https.get(url, { agent:false, family:4, signal, lookup:(_host,opts,done) => {
            if (opts.all) done(null, addresses.slice(0,1)); else done(null,addresses[0].address,4);
        }, headers: { 'User-Agent':'KBL-News/1.0 (tiemvangkimbaolam.id.vn)', 'Accept-Encoding':'identity', ...headers } }, res => {
            const status = res.statusCode, type = String(res.headers['content-type'] || '').split(';')[0].toLowerCase();
            if (status!==200 || (types.length&&!types.includes(type)) || Number(res.headers['content-length'])>maxBytes ||
                (res.headers['content-encoding'] && res.headers['content-encoding']!=='identity')) {
                res.destroy();
                reject(Error('Nguồn trả HTTP/định dạng/kích thước không được chấp nhận ('+status+', '+type+').'));
                return;
            }
            let count=0;
            const chunks=[];
            res.on('error',reject);
            res.on('data',chunk => {
                count += chunk.length;
                if (count>maxBytes) res.destroy(Error('Nguồn vượt hạn mức tải.')); else chunks.push(chunk);
            });
            res.on('end',() => resolve({bytes:Buffer.concat(chunks), type}));
        });
        request.on('error',reject);
    });
}
module.exports = { publicV4, allowedURL, get };
