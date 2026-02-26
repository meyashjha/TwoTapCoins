import { useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import useTokenMint from '../hooks/useTokenMint';
import TokenCard from './TokenCard';
import ShimmerUI from './ShimmerUI';
import ConnectWalletPopup from './ConnectWalletPopup';

const GenerateMint = () => {

    const [imageUrl, setImageUrl] = useState("https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRc18uLRAjE0Xd9ZYLrsR3L9o67Evm5jN-9jw&s");
    const [tokenData, setTokenData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
    const [decimals, setDecimals] = useState(9);
    const [initialSupply, setInitialSupply] = useState(1000000);
    const [showConnectPopup, setShowConnectPopup] = useState(false);
    const { publicKey } = useWallet();
    const { createToken } = useTokenMint();

    const parseTokenSuggestions = (content) => {
        const match = content.match(/```json\s*([\s\S]*?)\s*```/i);
        const jsonText = (match?.[1] ?? content).trim();
        const parsed = JSON.parse(jsonText);
        return Array.isArray(parsed) ? parsed : [parsed];
    };

    const generateToken = async () => {
        if (!publicKey) {
            setShowConnectPopup(true);
            return;
        }

        try {
            setLoading(true);
            setError("");


            const prompt = `Act as a creative meme strategist.Generate 5 unique crypto token names and ticker symbols inspired by internet culture, memes, AI, finance humor, and viral-style trends.
                                Rules:
                                - Output only valid JSON.
                                - Return a JSON array.
                                - Each object must contain exactly:
                                {"name": "TokenName", "symbol": "TICKER"}
                                - No explanations.
                                - No additional text.
                                - Symbols must be 3–6 uppercase letters.
                                - Names and symbols must be unique.
                                -Eamples:
                                    [
                                    {"name": "ExampleCoin", "symbol": "EXMPL"},
                                    {"name": "AnotherToken", "symbol": "ATKN"}
                                    ]`;

            const gptResponse = await fetch("https://parallel-search-api.vercel.app/gpt", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    model: "speed",
                    messages: [{ role: "user", content: prompt }],
                }),
            });
            const data = await gptResponse.json();
            const content = data?.choices?.[0]?.message?.content ?? '';
            console.log("Raw model content:", content);
            const suggestions = parseTokenSuggestions(content);
            const randomIndex = Math.floor(Math.random() * 5); // 0-4
            const topFive = suggestions.slice(0, 5);
            const topPick = topFive?.[randomIndex] || topFive?.[0] || suggestions?.[0];
            console.log("Token suggestions:", suggestions);
            console.log("Random pick index:", randomIndex);
            console.log("Top pick:", topPick);

            if (!topPick?.name || !topPick?.symbol) {
                throw new Error("GPT did not return a valid token name/symbol");
            }

            const imagePrompt = `Create a modern, high-resolution crypto token logo for a blockchain project named "${topPick.name}" with ticker symbol "${topPick.symbol}".Design a bold, iconic emblem that visually represents the theme and personality implied by the name "${topPick.name}". 
             Style: futuristic, Web3-native, minimal yet powerful, vector-based, centered composition.
             Requirements:
                - Circular coin-style logo
                - Prominent display of "${topPick.symbol}" in strong, clean typography
                - Subtle reference to blockchain, decentralization, or digital networks
                - Metallic, neon, or gradient lighting effects
                - Dark background for contrast
                - Ultra-sharp, 4K resolution
                - No mockups, no text paragraphs, no watermark
                Vibe: premium crypto brand, viral-ready, suitable for exchanges, wallets, and social media profile pictures.`

            const imageResponse = await fetch('https://image-genration-henna.vercel.app/generate', {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    prompt: imagePrompt ,
                }),
            });

            const imagedata = await imageResponse.json();
            const generatedImageUrl = imagedata?.gatewayUrl || imageUrl;
            setImageUrl(generatedImageUrl);

            const mintedtoken = await createToken(
                topPick.name,
                topPick.symbol,
                generatedImageUrl,
                "",
                Number(decimals),
                Number(initialSupply)
            );
            setTokenData((prev) => [...prev, mintedtoken]);
            console.log("minted token:", mintedtoken);

        } catch (error) {
            console.log("error", error);
            setError(error?.message || "Failed to generate token");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className='mx-auto flex w-full max-w-6xl flex-col items-center p-4 md:p-6'>
            <ConnectWalletPopup
                open={showConnectPopup}
                onClose={() => setShowConnectPopup(false)}
                title='Wallet Required'
                message='Please connect your wallet before generating and minting a token.'
            />

            <div className='mb-4 w-full rounded-xl border border-slate-700 bg-slate-900/80 p-4 shadow-sm md:p-5'>
                <div className='flex flex-wrap items-center justify-between gap-3'>
                    <div>
                        <p className='text-xs uppercase tracking-wide text-slate-400'>AI Token Studio</p>
                        <h2 className='text-2xl font-semibold text-slate-100'>Generate AI Token</h2>
                        <p className='text-sm text-slate-400'>Create a random token concept, auto-generate its logo, and mint instantly.</p>
                    </div>

                    <div className='flex flex-wrap items-center gap-2'>
                        <button
                            onClick={() => setShowAdvancedOptions((prev) => !prev)}
                            className={`rounded-lg border px-4 py-2 text-sm ${showAdvancedOptions
                                ? 'border-blue-500 bg-blue-900 text-blue-100'
                                : 'border-slate-600 bg-slate-900 text-slate-200 hover:bg-slate-800'
                                }`}
                        >
                            Advanced Options
                        </button>
                        <button
                            onClick={generateToken}
                            disabled={loading}
                            className='rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-60'
                        >
                            {loading ? 'Generating...' : 'Generate Token'}
                        </button>
                    </div>
                </div>

                <div className='mt-3 flex flex-wrap gap-2'>
                    <span className='rounded-full border border-slate-600 bg-slate-800 px-3 py-1 text-xs text-slate-200'>Auto logo generation</span>
                    <span className='rounded-full border border-slate-600 bg-slate-800 px-3 py-1 text-xs text-slate-200'>Token-2022 mint flow</span>
                </div>

                {showAdvancedOptions && (
                    <div className='mt-4 grid grid-cols-1 gap-3 rounded-lg border border-slate-700 bg-slate-950/50 p-3 md:grid-cols-2'>
                        <div>
                            <label className='mb-1 block text-sm text-slate-300'>Decimals</label>
                            <input
                                type='number'
                                min={0}
                                max={9}
                                value={decimals}
                                onChange={(e) => setDecimals(Number(e.target.value || 0))}
                                className='w-full rounded border border-slate-600 bg-slate-900 p-2 text-sm text-slate-100'
                            />
                        </div>

                        <div>
                            <label className='mb-1 block text-sm text-slate-300'>Initial Supply</label>
                            <input
                                type='number'
                                min={1}
                                value={initialSupply}
                                onChange={(e) => setInitialSupply(Number(e.target.value || 1))}
                                className='w-full rounded border border-slate-600 bg-slate-900 p-2 text-sm text-slate-100'
                            />
                        </div>
                    </div>
                )}
                {error && <p className='mt-2 text-sm text-red-400'>{error}</p>}
            </div>

            {loading && (
                <div className='w-full'>
                    <ShimmerUI rows={1} showHeader={false} />
                </div>
            )}

            <div className='mt-4 flex w-full max-w-6xl flex-wrap justify-center gap-4'>
                {tokenData.map((token, index) => (
                    <TokenCard
                        key={token?.mintKeypair?.publicKey?.toBase58?.() || index}
                        name={token?.metadata?.name}
                        symbol={token?.metadata?.symbol}
                        imageUrl={token?.metadata?.additionalMetadata?.[1]?.[1]}
                        mintAccount={token?.mintKeypair?.publicKey?.toBase58?.()}
                        owner={token?.metadata?.updateAuthority?.toBase58?.() || token?.metadata?.updateAuthority}
                        currentSupply={token.mintAmount}
                    />
                ))}

            </div>
        </div>
    )
}

export default GenerateMint

