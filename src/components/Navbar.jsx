import {
  WalletDisconnectButton,
  WalletMultiButton
} from '@solana/wallet-adapter-react-ui';
import NetworkSelector from './NetworkSelector';
import { Link } from 'react-router-dom';
const Navbar = () => {
  return (
    <div className='flex border-b justify-between p-2'>
      <Link to={'/'}>
      <div className='items-center pl-2 text-4xl flex flex-row hover:scale-105 transition-transform duration-700'>
      <img src='Twotapcoinsv1.png' alt='Logo' className='h-20 w-20 rounded-full'/>
      <span className='font-extrabold p-2'>TapCoins</span>
      </div>
      </Link>


    
    <div className="w-full flex items-center justify-end gap-4 p-4">
        <WalletMultiButton />
        <NetworkSelector/>
        
    </div>
    
    </div>
  )
}

export default Navbar