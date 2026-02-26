import React from 'react'

const TokenCard = ({ name, symbol, imageUrl, mintAccount, owner, currentSupply }) => {
  const shortOwner = typeof owner === 'string' && owner.length > 12
    ? `${owner.slice(0, 6)}...${owner.slice(-6)}`
    : owner;

  const shortMint = typeof mintAccount === 'string' && mintAccount.length > 12
    ? `${mintAccount.slice(0, 6)}...${mintAccount.slice(-6)}`
    : mintAccount;

  return (
    <div className='w-80 overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-lg transition hover:border-slate-500 hover:shadow-slate-900/40'>
      <img
        src={imageUrl}
        alt='Token Image'
        className='h-50 w-full'
      />

      <div className='p-4'>
        <h1 className='text-lg font-semibold text-slate-100'>{name || 'Unnamed Token'}</h1>
        <h2 className='mt-1 text-sm font-medium uppercase tracking-wide text-slate-400'>{symbol || '-'}</h2>

        <div className='mt-4 space-y-2 text-sm text-slate-300'>
          <p><span className='font-medium text-slate-100'>Owner:</span> {shortOwner || '-'}</p>
          <p><span className='font-medium text-slate-100'>Mint:</span> {shortMint || '-'}</p>
          <p><span className='font-medium text-slate-100'>Supply:</span> {currentSupply ?? '-'}</p>
        </div>
      </div>
    </div>
  )
}

export default TokenCard