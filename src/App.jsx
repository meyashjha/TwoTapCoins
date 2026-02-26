import './App.css'
// wallet adapter imports
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { clusterApiUrl } from '@solana/web3.js';
import {
  WalletModalProvider
} from '@solana/wallet-adapter-react-ui';
import '@solana/wallet-adapter-react-ui/styles.css';
import Navbar from './components/Navbar';
import { Outlet } from "react-router-dom";
import Sidebar from './components/Sidebar';
import { useMemo, useState } from "react";
import { UserContext } from './utils/context';

const DEVNET_RPC = import.meta.env.VITE_SOLANA_DEVNET_RPC || clusterApiUrl('devnet')
const MAINNET_RPC = import.meta.env.VITE_SOLANA_MAINNET_RPC || clusterApiUrl('mainnet-beta')


function App() {
  const [network, setNetwork] = useState('devnet')

  const endpoint = network === 'devnet' ? DEVNET_RPC : MAINNET_RPC

  const toggleNetwork = () => {
    setNetwork((currentNetwork) => currentNetwork === 'devnet' ? 'mainnet' : 'devnet')
  }

  const providerValue = useMemo(() => ({
    network,
    endpoint,
    toggleNetwork
  }), [network, endpoint])

  return (
    <UserContext.Provider value={providerValue}>
      <ConnectionProvider endpoint={endpoint}>
        <WalletProvider wallets={[]} autoConnect>
          <WalletModalProvider>
              <div className='flex h-screen flex-col overflow-hidden'>
                <Navbar/>
                <div className='flex min-h-0 flex-1 overflow-hidden'>
                  <Sidebar/>
                  <div className='min-h-0 flex-1 overflow-y-auto'>
                    <Outlet/>
                  </div>
                </div>
              </div>
          </WalletModalProvider>
        </WalletProvider>
      </ConnectionProvider>
    </UserContext.Provider>
  )
}

export default App

// npm install @solana/spl-token @solana/web3.js
