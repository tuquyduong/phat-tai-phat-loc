// Bộ biểu tượng riêng của app Chi Mai. Mỗi hình có một lớp màu (.lop) và nét vẽ, đổi màu theo giao diện.
const HINH = {
  home: <><path className="lop" d="M4 11.2 12 4.6l8 6.6V19a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 19z" /><path d="M3 12 12 4.6 21 12M5 10.6V19a1.6 1.6 0 0 0 1.6 1.6h10.8A1.6 1.6 0 0 0 19 19v-8.4" /><path d="M9.7 20.4v-4.6a2.3 2.3 0 0 1 4.6 0v4.6" /></>,
  expenses: <><rect className="lop" x="3.4" y="7" width="17.2" height="13" rx="3" /><path d="M6 7.1 14.9 3.9a1.6 1.6 0 0 1 2.1 1.5V7" /><rect x="3.4" y="7" width="17.2" height="13" rx="3" /><path d="M20.6 11.3h-4.1a2.2 2.2 0 0 0 0 4.4h4.1" /><path d="M16.7 13.5h.01" strokeWidth="2.2" /></>,
  lab: <><path className="lop" d="M7.6 14.3h8.8l2.5 4.1a1.5 1.5 0 0 1-1.3 2.3H6.4a1.5 1.5 0 0 1-1.3-2.3z" /><path d="M9 3.4h6M10.2 3.4v5.7l-5.1 8.6a2 2 0 0 0 1.7 3h10.4a2 2 0 0 0 1.7-3l-5.1-8.6V3.4" /><path d="M7.6 14.3c1.5-.9 2.9-.9 4.4 0s2.9.9 4.4 0" /></>,
  jewelry: <><path className="lop" d="M9.2 3.4h5.6l2.2 2.7-5 4.5-5-4.5z" /><path d="M9.2 3.4h5.6l2.2 2.7-5 4.5-5-4.5zM7 6.1h10" /><path d="M9.4 9.7a5.9 5.9 0 1 0 5.2 0" /></>,
  viec: <><rect className="lop" x="4" y="5.4" width="16" height="15.2" rx="3" /><rect x="4" y="5.4" width="16" height="15.2" rx="3" /><path d="M8.2 3.3v4M15.8 3.3v4M4 10.3h16" /><path d="m9 15.3 2.1 2.1 4-4.1" /></>,
  tqd: <><path className="lop" d="M4 10.7h12.8v3.7a5.8 5.8 0 0 1-5.8 5.8H9.8A5.8 5.8 0 0 1 4 14.4z" /><path d="M4 10.7h12.8v3.7a5.8 5.8 0 0 1-5.8 5.8H9.8A5.8 5.8 0 0 1 4 14.4zM16.8 11.9h1.3a2.4 2.4 0 0 1 0 4.8h-1.7" /><path d="M8.3 7.7c-1.1-1.3 1.1-2.2 0-3.8M12.5 7.7c-1.1-1.3 1.1-2.2 0-3.8" /></>,
}
export default function Bieu({ k, size = 24, className = '' }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} className={'bieu ' + className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{HINH[k]}</svg>
}
