import Bieu from './Bieu'
// ============================================
// BOTTOM TABS - FILE MỚI
// Navigation bar dưới cùng cho multi-module
// ============================================

const ALL_TABS = [
  { id: 'home', label: 'Trang chủ' },
  { id: 'expenses', label: 'Thu Chi' },
  { id: 'lab', label: 'Lab' },
  { id: 'jewelry', label: 'Trang sức' },
  { id: 'viec', label: 'Việc' },
]

export default function BottomTabs({ activeTab, onTabChange, activeModules = [] }) {
  // Luôn hiện Home, các tab khác tùy thuộc activeModules
  const visibleTabs = ALL_TABS.filter(tab =>
    tab.id === 'home' || tab.id === 'viec' || activeModules.includes(tab.id)
  )

  return (
    <nav className="thanh-tab fixed bottom-0 left-0 right-0 z-50" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      <div className="flex justify-around items-stretch max-w-2xl mx-auto px-1">
        {visibleTabs.map(tab => {
          const isActive = activeTab === tab.id
          return (
            <button key={tab.id} onClick={() => onTabChange(tab.id)} aria-current={isActive ? 'page' : undefined}
              className={`nut-tab ${isActive ? 'dang-mo' : ''}`} data-k={tab.id}>
              <span className="tab-bieu"><Bieu k={tab.id} size={26} /></span>
              <span className="tab-chu">{tab.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
