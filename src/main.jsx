import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import GenerateMint from './components/GenerateMint.jsx';
import YourTokens from './components/YourTokens.jsx';
import ManualMint from './components/ManualMint.jsx';
import Transactions from './components/Transactions';
import YourHoldings from './components/YourHoldings.jsx';
import Landing from './components/Landing.jsx';

  const router = createBrowserRouter([
        { path: '/', element: <App />,
          children:[
            {
              path:'/ai-mint',
              element:<GenerateMint/>
            },
            {
              path:'/',
              element:<Landing/>
            },{
              path:'/your-tokens',
              element: <YourTokens/>
            },
            {
              path:'/manual-mint',
              element: <ManualMint/>
            },
            {
              path:'/your-transactions',
              element:<Transactions/>

            },
            {
              path:'/your-holdings',
              element:<YourHoldings/>
            }
          ]
        },
    ]);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router}/>
  </StrictMode>,
)
