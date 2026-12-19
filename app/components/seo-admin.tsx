'use client';
import { useEffect, useMemo, useState } from 'react';
import { Eye, Share2, Search, PhoneCall, RefreshCw, ExternalLink, ChevronDown, ChevronUp, ShieldCheck, ShieldOff } from 'lucide-react';
import { api } from './ui';
import { IGNORE_TRAFFIC_KEY } from './traffic';

type SeoRow = { id: string; day: string; event: string; source: string; count: number };

const EVENT_META: Record<string, { label: string; kind: 'visit' | 'view' | 'action' }> = {
  visit: { label: 'Khách thực duy nhất', kind: 'visit' },
  view: { label: 'Xem trang & bảng giá', kind: 'view' },
  product: { label: 'Xem chi tiết mẫu POS', kind: 'action' },
  zalo: { label: 'Bấm hỏi mẫu Zalo', kind: 'action' },
  directions: { label: 'Bấm chỉ đường Maps', kind: 'action' },
  map: { label: 'Mở bản đồ cửa hàng', kind: 'action' },
  call: { label: 'Bấm gọi điện thoại', kind: 'action' },
  phone: { label: 'Bấm gọi điện thoại', kind: 'action' },
  consult: { label: 'Gửi câu hỏi tư vấn', kind: 'action' },
  reserve: { label: 'Gửi yêu cầu giữ mẫu', kind: 'action' },
  order: { label: 'Gửi yêu cầu giữ mẫu', kind: 'action' }
};

const SOURCE_LABELS: Record<string, string> = {
  direct: 'Trực tiếp / Quét QR quầy',
  internal: 'Điều hướng trong web',
  facebook: 'Facebook Page',
  google: 'Google Tìm kiếm',
  bing: 'Bing Search',
  yahoo: 'Yahoo Search',
  duckduckgo: 'DuckDuckGo',
  chatgpt: 'ChatGPT AI',
  perplexity: 'Perplexity AI',
  youtube: 'YouTube Video',
  threads: 'Threads',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  zalo: 'Zalo',
  telegram: 'Telegram',
  referral: 'Website giới thiệu',
  campaign: 'Chiến dịch UTM'
};

const SOCIAL_SET = new Set(['facebook', 'youtube', 'threads', 'instagram', 'tiktok', 'telegram', 'zalo']);
const SEARCH_SET = new Set(['google', 'bing', 'yahoo', 'duckduckgo', 'chatgpt', 'perplexity']);
const OTHER_SET = new Set(['referral', 'campaign', 'internal']);

function fmtDayVi(iso: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

function fmtShortDay(iso: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? `${m[3]}/${m[2]}` : iso;
}

export default function SEOAdmin() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [range, setRange] = useState<'7d' | 'today' | '30d'>('7d');
  const [tableFilter, setTableFilter] = useState<'all' | 'visit' | 'action' | 'external'>('all');
  const [showGuide, setShowGuide] = useState(false);
  const [ignoreSelf, setIgnoreSelf] = useState(true);

  useEffect(() => {
    try {
      const cur = localStorage.getItem(IGNORE_TRAFFIC_KEY);
      if (cur === null) {
        localStorage.setItem(IGNORE_TRAFFIC_KEY, '1');
        setIgnoreSelf(true);
      } else {
        setIgnoreSelf(cur === '1');
      }
    } catch {}
  }, []);

  function toggleIgnoreSelf() {
    const next = !ignoreSelf;
    setIgnoreSelf(next);
    try {
      localStorage.setItem(IGNORE_TRAFFIC_KEY, next ? '1' : '0');
    } catch {}
  }

  async function load() {
    setLoading(true);
    try {
      setData(await api('admin/seo-status'));
      setError('');
    } catch (e: any) {
      setError(e.message || 'Chưa tải được thống kê SEO.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const rawRows: SeoRow[] = Array.isArray(data?.rows) ? data.rows : [];

  const filteredByRange = useMemo(() => {
    if (!rawRows.length) return [];
    const sortedDays = [...new Set(rawRows.map(r => r.day))].sort().reverse();
    const latestDay = sortedDays[0];
    if (range === 'today') return rawRows.filter(r => r.day === latestDay);
    const maxDays = range === '7d' ? 7 : 30;
    const allowedDays = new Set(sortedDays.slice(0, maxDays));
    return rawRows.filter(r => allowedDays.has(r.day));
  }, [rawRows, range]);

  const stats = useMemo(() => {
    let uniqueVisitors = 0;
    let views = 0, social = 0, search = 0, actions = 0, direct = 0, other = 0;
    const byDay = new Map<string, { total: number; ext: number; unique: number }>();

    for (const r of filteredByRange) {
      const n = Number(r.count) || 0;
      const ev = String(r.event || '').toLowerCase();
      const src = String(r.source || '').toLowerCase();
      const cur = byDay.get(r.day) || { total: 0, ext: 0, unique: 0 };

      // Keep unique visitor rows completely separate so they never double-count with pageviews
      if (ev === 'visit') {
        uniqueVisitors += n;
        cur.unique += n;
        byDay.set(r.day, cur);
        continue;
      }

      const isAction = (EVENT_META[ev]?.kind === 'action') || (ev !== 'view');
      if (isAction) actions += n; else views += n;
      if (SOCIAL_SET.has(src)) social += n;
      else if (SEARCH_SET.has(src)) search += n;
      else if (OTHER_SET.has(src)) other += n;
      else direct += n;

      cur.total += n;
      if (SOCIAL_SET.has(src) || SEARCH_SET.has(src)) cur.ext += n;
      byDay.set(r.day, cur);
    }

    const totalAll = views + actions;
    const maxChartPoints = range === '30d' ? 30 : 7;
    const daySeries = [...byDay.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-maxChartPoints);
    const pct = (v: number) => totalAll > 0 ? Math.round((v / totalAll) * 100) : 0;
    const socialShare = pct(social);
    const searchShare = pct(search);
    const otherShare = pct(other);
    const directShare = totalAll > 0 ? Math.max(0, 100 - socialShare - searchShare - otherShare) : 0;

    return {
      uniqueVisitors,
      views,
      social,
      search,
      actions,
      direct,
      other,
      totalAll,
      socialShare,
      searchShare,
      otherShare,
      directShare,
      daySeries
    };
  }, [filteredByRange, range]);

  const tableRows = useMemo(() => {
    return filteredByRange
      .filter(r => {
        const ev = String(r.event || '').toLowerCase();
        const src = String(r.source || '').toLowerCase();
        if (tableFilter === 'visit') return ev === 'visit';
        if (tableFilter === 'action') return (EVENT_META[ev]?.kind === 'action') || (ev !== 'view' && ev !== 'visit');
        if (tableFilter === 'external') return SOCIAL_SET.has(src) || SEARCH_SET.has(src);
        return true;
      })
      .sort((a, b) => b.day.localeCompare(a.day) || (Number(b.count) || 0) - (Number(a.count) || 0));
  }, [filteredByRange, tableFilter]);

  const chartGeometry = useMemo(() => {
    const pts = stats.daySeries;
    if (!pts.length) return null;
    const items = pts.length === 1 ? [[pts[0][0], pts[0][1]], [pts[0][0], pts[0][1]]] as const : pts;
    const maxVal = Math.max(10, ...items.map(([, v]) => Math.max(v.total, v.unique)));
    const x0 = 46, x1 = 684, yTop = 24, yBot = 156;
    const toCoord = (idx: number, val: number) => {
      const x = items.length === 1 ? (x0 + x1) / 2 : x0 + (idx / (items.length - 1)) * (x1 - x0);
      const y = yBot - (val / maxVal) * (yBot - yTop);
      return [Math.round(x * 10) / 10, Math.round(y * 10) / 10] as const;
    };
    const smoothPath = (coords: ReadonlyArray<readonly [number, number]>) => {
      if (!coords.length) return '';
      let d = `M${coords[0][0]},${coords[0][1]}`;
      for (let i = 1; i < coords.length; i++) {
        const [px, py] = coords[i - 1], [cx, cy] = coords[i];
        const mx = Math.round(((px + cx) / 2) * 10) / 10;
        d += ` C${mx},${py} ${mx},${cy} ${cx},${cy}`;
      }
      return d;
    };
    const totalCoords = items.map(([, v], i) => toCoord(i, v.total));
    const extCoords = items.map(([, v], i) => toCoord(i, v.ext));
    const uniqueCoords = items.map(([, v], i) => toCoord(i, v.unique));
    const totalLine = smoothPath(totalCoords);
    const extLine = smoothPath(extCoords);
    const uniqueLine = smoothPath(uniqueCoords);
    // Thin X-axis labels cleanly when plotting 15–30 days so dates never collide
    const step = items.length > 16 ? Math.ceil(items.length / 7) : items.length > 10 ? 2 : 1;
    const labels = items
      .map(([d], i) => ({ i, x: totalCoords[i][0], text: fmtShortDay(d) }))
      .filter(({ i }) => i === 0 || i === items.length - 1 || i % step === 0);

    return {
      maxVal,
      labels,
      totalLine,
      totalArea: `${totalLine} L${totalCoords.at(-1)![0]},${yBot} L${totalCoords[0][0]},${yBot} Z`,
      extLine,
      extArea: `${extLine} L${extCoords.at(-1)![0]},${yBot} L${extCoords[0][0]},${yBot} Z`,
      uniqueLine,
      hasUnique: stats.uniqueVisitors > 0,
      lastDot: totalCoords.at(-1)!
    };
  }, [stats.daySeries, stats.uniqueVisitors]);

  const dDirect = stats.directShare;
  const dSocial = stats.socialShare;
  const dSearch = stats.searchShare;
  const dOther = stats.otherShare;

  return (
    <div className="kbl-seo-suite">
      <div className="kbl-seo-toolbar">
        <div className="kbl-seg-group" role="tablist" aria-label="Khoảng thời gian">
          {([
            ['7d', '7 ngày qua'],
            ['today', 'Ngày mới nhất'],
            ['30d', '30 ngày']
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={'kbl-seg-btn' + (range === key ? ' active' : '')}
              onClick={() => setRange(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="kbl-toolbar-actions">
          <button
            type="button"
            className="button secondary"
            onClick={toggleIgnoreSelf}
            title="Loại trừ trình duyệt của chủ tiệm/nhân viên để không làm lệch số khách thực"
          >
            {ignoreSelf ? <ShieldCheck size={15} /> : <ShieldOff size={15} />}
            {ignoreSelf ? ' Đang không đếm máy này' : ' Đang tính máy này'}
          </button>
          <button type="button" className="button secondary" onClick={load} disabled={loading}>
            <RefreshCw size={15} /> {loading ? 'Đang tải…' : 'Làm mới số liệu'}
          </button>
          <a
            className="button"
            href="https://search.google.com/search-console?resource_id=sc-domain%3Atiemvangkimbaolam.id.vn"
            target="_blank"
            rel="noreferrer"
          >
            Mở Search Console <ExternalLink size={14} />
          </a>
        </div>
      </div>

      {error && <div className="error-box" role="alert">{error}</div>}

      {/* 4 CHAMPAGNE & PEARL KPI CARDS */}
      <div className="kbl-kpi-grid">
        <article className="kbl-kpi-card featured">
          <div className="kbl-kpi-head">
            <span>TỔNG LƯỢT XEM &amp; KHÁCH THỰC</span>
            <span className="kbl-kpi-icon"><Eye size={17} /></span>
          </div>
          <div className="kbl-kpi-num">
            <strong>{stats.views.toLocaleString('vi-VN')}</strong>
            <span className="kbl-delta">
              {stats.uniqueVisitors > 0
                ? `${stats.uniqueVisitors.toLocaleString('vi-VN')} khách duy nhất`
                : `${stats.totalAll.toLocaleString('vi-VN')} tổng sự kiện`}
            </span>
          </div>
          <p className="kbl-kpi-sub">
            {stats.uniqueVisitors > 0
              ? 'Đã lọc bot, chống F5 trùng & tách riêng khách thực duy nhất theo ngày (giờ VN)'
              : 'Khách mở xem bảng giá, trang chủ, danh mục & tra cứu (đã bật lọc bot từ hôm nay)'}
          </p>
        </article>

        <article className="kbl-kpi-card">
          <div className="kbl-kpi-head">
            <span>LƯU LƯỢNG MẠNG XÃ HỘI</span>
            <span className="kbl-kpi-icon"><Share2 size={17} /></span>
          </div>
          <div className="kbl-kpi-num">
            <strong>{stats.social.toLocaleString('vi-VN')}</strong>
            <span className="kbl-delta">{stats.socialShare}% tỷ trọng</span>
          </div>
          <p className="kbl-kpi-sub">Facebook · TikTok · YouTube · Threads · Instagram · Zalo</p>
        </article>

        <article className="kbl-kpi-card">
          <div className="kbl-kpi-head">
            <span>TÌM KIẾM GOOGLE &amp; AI</span>
            <span className="kbl-kpi-icon"><Search size={17} /></span>
          </div>
          <div className="kbl-kpi-num">
            <strong>{stats.search.toLocaleString('vi-VN')}</strong>
            <span className="kbl-delta">{stats.searchShare}% tỷ trọng</span>
          </div>
          <p className="kbl-kpi-sub">Google · Bing · ChatGPT · Perplexity · Schema &amp; SSR</p>
        </article>

        <article className="kbl-kpi-card">
          <div className="kbl-kpi-head">
            <span>TƯƠNG TÁC CHUYỂN ĐỔI</span>
            <span className="kbl-kpi-icon"><PhoneCall size={17} /></span>
          </div>
          <div className="kbl-kpi-num">
            <strong>{stats.actions.toLocaleString('vi-VN')}</strong>
            <span className="kbl-delta">Khách thực tế</span>
          </div>
          <p className="kbl-kpi-sub">Bấm nhắn Zalo hỏi mẫu · Gọi điện · Chỉ đường Maps · Giữ mẫu</p>
        </article>
      </div>

      {/* BENTO CHARTS */}
      <div className="kbl-bento-row">
        <section className="kbl-bento-card">
          <div className="kbl-bento-head">
            <div>
              <h2>Xu hướng truy cập &amp; tìm kiếm ({range === '30d' ? '30 ngày' : range === 'today' ? 'Ngày mới nhất' : '7 ngày qua'})</h2>
              <p>Ghi nhận thực tế theo giờ Việt Nam (UTC+7) — đã lọc bot &amp; không dùng cookie theo dõi</p>
            </div>
            <div className="kbl-chart-legend">
              <span><i style={{ background: '#831d27' }} />Tổng tương tác</span>
              {stats.uniqueVisitors > 0 && <span><i style={{ background: '#137547' }} />Khách duy nhất</span>}
              <span><i style={{ background: '#c99235' }} />Mạng xã hội &amp; Google/AI</span>
            </div>
          </div>

          {chartGeometry ? (
            <div className="kbl-svg-wrap">
              <svg viewBox="0 0 710 184" width="100%" height="184" aria-label="Biểu đồ xu hướng truy cập">
                <defs>
                  <linearGradient id="kblBurgArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#831d27" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="#831d27" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="kblGoldArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#c99235" stopOpacity="0.26" />
                    <stop offset="100%" stopColor="#c99235" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <g stroke="#efe4d2" strokeDasharray="4 4">
                  <line x1="40" y1="24" x2="690" y2="24" />
                  <line x1="40" y1="68" x2="690" y2="68" />
                  <line x1="40" y1="112" x2="690" y2="112" />
                  <line x1="40" y1="156" x2="690" y2="156" />
                </g>
                <g fill="#8c725e" fontSize="11" fontWeight="600">
                  <text x="4" y="28">{chartGeometry.maxVal}</text>
                  <text x="4" y="92">{Math.round(chartGeometry.maxVal / 2)}</text>
                  <text x="14" y="160">0</text>
                  {chartGeometry.labels.map((lb, idx) => (
                    <text key={idx} x={lb.x} y="177" textAnchor="middle">{lb.text}</text>
                  ))}
                </g>
                <path d={chartGeometry.totalArea} fill="url(#kblBurgArea)" />
                <path d={chartGeometry.totalLine} fill="none" stroke="#831d27" strokeWidth="3" strokeLinecap="round" />
                <path d={chartGeometry.extArea} fill="url(#kblGoldArea)" />
                <path d={chartGeometry.extLine} fill="none" stroke="#c99235" strokeWidth="2.5" strokeLinecap="round" />
                {chartGeometry.hasUnique && (
                  <path d={chartGeometry.uniqueLine} fill="none" stroke="#137547" strokeWidth="2.4" strokeDasharray="5 3" strokeLinecap="round" />
                )}
                <circle cx={chartGeometry.lastDot[0]} cy={chartGeometry.lastDot[1]} r="5.5" fill="#831d27" stroke="#fde6b0" strokeWidth="2.5" />
              </svg>
            </div>
          ) : (
            <p className="small muted" style={{ padding: '32px 0' }}>Chưa có dữ liệu theo ngày trong khoảng đã chọn.</p>
          )}
        </section>

        <section className="kbl-bento-card">
          <div className="kbl-bento-head">
            <div>
              <h2>Cơ cấu nguồn khách</h2>
              <p>Phân bổ theo kênh giới thiệu (giữ nguồn theo phiên)</p>
            </div>
          </div>
          <div className="kbl-donut-layout">
            <svg width="132" height="132" viewBox="0 0 42 42" style={{ flexShrink: 0 }}>
              <circle cx="21" cy="21" r="15.915" fill="none" stroke="#f3eadb" strokeWidth="5.5" />
              {stats.totalAll > 0 && (
                <>
                  <circle cx="21" cy="21" r="15.915" fill="none" stroke="#831d27" strokeWidth="5.5" strokeDasharray={`${dDirect} ${100 - dDirect}`} strokeDashoffset="25" />
                  <circle cx="21" cy="21" r="15.915" fill="none" stroke="#c99235" strokeWidth="5.5" strokeDasharray={`${dSocial} ${100 - dSocial}`} strokeDashoffset={String(25 - dDirect)} />
                  <circle cx="21" cy="21" r="15.915" fill="none" stroke="#137547" strokeWidth="5.5" strokeDasharray={`${dSearch} ${100 - dSearch}`} strokeDashoffset={String(25 - dDirect - dSocial)} />
                  {dOther > 0 && (
                    <circle cx="21" cy="21" r="15.915" fill="none" stroke="#6c757d" strokeWidth="5.5" strokeDasharray={`${dOther} ${100 - dOther}`} strokeDashoffset={String(25 - dDirect - dSocial - dSearch)} />
                  )}
                </>
              )}
              <text x="21" y="20.5" textAnchor="middle" fontSize="6.8" fontWeight="800" fill="#24150e">{stats.totalAll}</text>
              <text x="21" y="25.5" textAnchor="middle" fontSize="3.3" fontWeight="700" fill="#846b59">SỰ KIỆN</text>
            </svg>
            <div className="kbl-donut-list">
              <div className="kbl-donut-row">
                <span><i style={{ background: '#831d27' }} />Trực tiếp / QR</span>
                <b>{dDirect}%</b>
              </div>
              <div className="kbl-donut-row">
                <span><i style={{ background: '#c99235' }} />Mạng xã hội</span>
                <b>{dSocial}%</b>
              </div>
              <div className="kbl-donut-row">
                <span><i style={{ background: '#137547' }} />Google &amp; AI</span>
                <b>{dSearch}%</b>
              </div>
              {stats.other > 0 && (
                <div className="kbl-donut-row">
                  <span><i style={{ background: '#6c757d' }} />Giới thiệu / Khác</span>
                  <b>{dOther}%</b>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* BENTO BOTTOM: CLEAN TABLE + LOCAL ENTITY STATUS */}
      <div className="kbl-bento-row">
        <section className="kbl-bento-card">
          <div className="kbl-bento-head">
            <div>
              <h2>Bảng chi tiết tương tác thực tế</h2>
              <p>{data?.note || 'Ngày thống kê theo giờ Việt Nam (UTC+7) — đã lọc bot và không lưu IP, cookie hay số điện thoại khách.'}</p>
            </div>
            <div className="kbl-seg-group">
              {([
                ['all', 'Tất cả'],
                ['visit', 'Khách duy nhất'],
                ['action', 'Bấm liên hệ'],
                ['external', 'Google & MXH']
              ] as const).map(([k, lb]) => (
                <button
                  key={k}
                  type="button"
                  className={'kbl-seg-btn' + (tableFilter === k ? ' active' : '')}
                  onClick={() => setTableFilter(k)}
                >
                  {lb}
                </button>
              ))}
            </div>
          </div>

          {tableRows.length > 0 ? (
            <div className="kbl-table-scroll">
              <table className="kbl-lux-table">
                <thead>
                  <tr>
                    <th>Ngày (VN)</th>
                    <th>Thao tác khách</th>
                    <th>Kênh dẫn nguồn</th>
                    <th className="num">Lượt ghi nhận</th>
                  </tr>
                </thead>
                <tbody>
                  {tableRows.slice(0, 60).map((r: SeoRow) => {
                    const evKey = String(r.event || '').toLowerCase();
                    const srcKey = String(r.source || '').toLowerCase();
                    const meta = EVENT_META[evKey] || { label: r.event, kind: evKey === 'view' ? 'view' : evKey === 'visit' ? 'visit' : 'action' };
                    const srcLabel = SOURCE_LABELS[srcKey] || r.source;
                    return (
                      <tr key={r.id}>
                        <td className="nowrap"><strong>{fmtDayVi(r.day)}</strong></td>
                        <td>
                          <span className={'kbl-tag ' + (meta.kind === 'action' ? 'kbl-tag-act' : 'kbl-tag-view')}>
                            {meta.label}
                          </span>
                        </td>
                        <td>
                          <span className="kbl-tag kbl-tag-src">{srcLabel}</span>
                        </td>
                        <td className="num"><strong>{Number(r.count || 0).toLocaleString('vi-VN')} {meta.kind === 'visit' ? 'khách' : 'lượt'}</strong></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="small muted" style={{ padding: '20px 0' }}>Chưa có lượt ghi nhận theo bộ lọc này. Hệ thống không tạo dữ liệu giả để lấp bảng.</p>
          )}

          <div className="kbl-privacy-foot">
            <ShieldCheck size={15} />
            <span>Đã bật lọc Bot/Crawler, tách Khách duy nhất/ngày &amp; tự động bỏ qua thiết bị đã đăng nhập Admin.</span>
          </div>
        </section>

        <section className="kbl-bento-card">
          <div className="kbl-bento-head">
            <div>
              <h2>Tiến độ Phủ sóng Địa phương</h2>
              <p>Dĩ An · Tân Đông Hiệp · Nguyễn Thị Tươi</p>
            </div>
          </div>

          <div className="kbl-entity-stack">
            <div className="kbl-entity-row">
              <div>
                <strong>Search Console &amp; Sitemap</strong>
                <span>Đã xác minh domain &amp; gửi sitemap.xml</span>
              </div>
              <span className="kbl-status-pill ok">Hoàn tất</span>
            </div>
            <div className="kbl-entity-row">
              <div>
                <strong>Chuẩn AI Citation (GEO)</strong>
                <span>SSR bảng giá tĩnh + Schema JewelryStore &amp; FAQ</span>
              </div>
              <span className="kbl-status-pill ok">Hoàn tất</span>
            </div>
            <div className="kbl-entity-row">
              <div>
                <strong>Google Maps: 59/1 Nguyễn Thị Tươi</strong>
                <span>Đã xác minh tích xanh · Danh mục chính Cửa hàng trang sức</span>
              </div>
              <span className="kbl-status-pill ok">Đã duyệt</span>
            </div>
            <div className="kbl-entity-row">
              <div>
                <strong>Đánh giá 5★ thật tại quầy</strong>
                <span>Mục tiêu 20–50 đánh giá có ảnh thật · <a href="https://g.page/r/CUd6U2C4KUdIEBM/review" target="_blank" rel="noreferrer" style={{ color: '#831d27', textDecoration: 'underline', fontWeight: 600 }}>Mở link đánh giá ↗</a></span>
              </div>
              <span className="kbl-status-pill warn">Đang tăng</span>
            </div>
          </div>

          <button
            type="button"
            className="kbl-guide-toggle"
            onClick={() => setShowGuide(v => !v)}
          >
            <span>Danh sách 5 đầu việc kiểm tra định kỳ</span>
            {showGuide ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>

          {showGuide && (
            <ol className="kbl-guide-list">
              <li>Kiểm tra Google Search Console định kỳ để theo dõi các URL sản phẩm và bản tin được lập chỉ mục.</li>
              <li>Giữ thông tin trên Google Business Profile khớp 100% với địa chỉ 59/1 Nguyễn Thị Tươi, SĐT và giờ mở cửa 07:00–21:00.</li>
              <li>Đặt bảng QR đánh giá 5★ tại quầy để mời khách quen đánh giá kèm hình chụp thật.</li>
              <li>Trong Admin → Cài đặt: kiểm tra địa chỉ, số điện thoại để Schema tự động đồng bộ chuẩn xác.</li>
              <li>Ưu tiên bật trưng bày các mẫu có ảnh chụp thật rõ nét theo từng danh mục nhẫn, dây, bông tai, lắc vòng.</li>
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
