
import { useContext } from "react"
import { UserContext } from "../utils/context"

const NetworkSelector = () => {
  const { network, toggleNetwork } = useContext(UserContext)
  const isDevnet = network === 'devnet'

  return (
    <button
      type="button"
      onClick={toggleNetwork}
      className={`w-24 p-2 m-2 text-white rounded-lg cursor-pointer ${isDevnet ? 'bg-green-600 hover:bg-green-500' : 'bg-blue-600 hover:bg-blue-500'}`}
    >
      {isDevnet ? 'Devnet' : 'Mainnet'}
    </button>
  )
}

export default NetworkSelector