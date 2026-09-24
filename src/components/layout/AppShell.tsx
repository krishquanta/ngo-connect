import BottomNav from './BottomNav'
import FAB from './FAB'

export default function AppShell({ children, hideFAB }: { children: React.ReactNode; hideFAB?: boolean }) {
  return (
    <div className="min-h-dvh bg-[#F5F4F0] pb-24 md:pb-10">
      {children}
      {!hideFAB && <FAB />}
      <BottomNav />
    </div>
  )
}
