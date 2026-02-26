import { useState } from "react"
import { Link } from "react-router-dom"

const Sidebar = () => {
  const [showSidebar, setShowSidebar] = useState(false)

  return (
    <div className={`h-full shrink-0 overflow-y-auto flex flex-col ${showSidebar ? 'w-64' : 'w-16'} bg-slate-900 border-r border-slate-600 p-2 transition-all duration-300`}>

      <div className="flex w-full items-center justify-between">
        {showSidebar ? (
          <h1 className="text-sm font-medium text-white">Welcome To TwoTapCoins !</h1>
        ) : (
          <span />
        )}

        <button
          onClick={() => setShowSidebar((prev) => !prev)}
          className="rounded p-1 text-white hover:bg-slate-700 hover:scale-110 cursor-pointer"
        >
          {showSidebar ? <i className="fa-solid fa-angles-left" /> : <i className="fa-solid fa-angles-right" />}
        </button>
      </div>

      {showSidebar ? (<div className="mt-3 space-y-2 text-slate-100">
       <Link to={'/ai-mint'}> <h1 className="p-2 rounded-2xl hover:bg-slate-600 items-center cursor-pointer">AI Mint</h1></Link>
        <Link to={'/manual-mint'}><h1 className="p-2 rounded-2xl hover:bg-slate-600 items-center cursor-pointer">Manual Mint</h1></Link>
        <Link to={'/your-tokens'}><h1 className="p-2 rounded-2xl hover:bg-slate-600 items-center cursor-pointer">Your Tokens </h1></Link>
        <Link to={'/your-holdings'}><h1 className="p-2 rounded-2xl hover:bg-slate-600 items-center cursor-pointer">Your Holdings</h1></Link>
        <Link to={'/your-transactions'}><h1 className="p-2 rounded-2xl hover:bg-slate-600 items-center cursor-pointer">Transactions</h1></Link>
      </div>) : (<span />)}
    </div>
  )
}

export default Sidebar