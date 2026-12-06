import { Stage } from './components/Stage'
import { BalconyHUD, Finish, InteriorHUD, Landing, Loader } from './components/UI'

export default function App() {
  return (
    <main className="fixed inset-0 overflow-hidden bg-[#0d0b09] text-white">
      <Stage />
      <Finish />
      <Landing />
      <InteriorHUD />
      <BalconyHUD />
      <Loader />
    </main>
  )
}
