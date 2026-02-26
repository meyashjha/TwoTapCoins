import { useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import useTokenMint from "../hooks/useTokenMint";
import TokenCard from "./TokenCard";
import { uploadImageToPinata } from "../utils/pinata";
import ConnectWalletPopup from "./ConnectWalletPopup";

const ManualMint = () => {
	const { createToken } = useTokenMint();
	const { publicKey } = useWallet();

	const [name, setName] = useState("");
	const [symbol, setSymbol] = useState("");
	const [imageUrl, setImageUrl] = useState("");
	const [imageFile, setImageFile] = useState(null);
	const [description, setDescription] = useState("");
	const [decimal, setDecimal] = useState(9);
	const [supply, setSupply] = useState(1000000);
	const [mintedToken, setMintedToken] = useState(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const [showConnectPopup, setShowConnectPopup] = useState(false);

	const handleMint = async () => {
		if (!publicKey) {
			setShowConnectPopup(true);
			return;
		}

		try {
			setError("");
			setLoading(true);
			let resolvedImageUrl = imageUrl.trim();

			if (!resolvedImageUrl && imageFile) {
				const uploadResult = await uploadImageToPinata(imageFile);
				resolvedImageUrl = uploadResult.gatewayUrl;
				setImageUrl(uploadResult.gatewayUrl);
			}

			if (!resolvedImageUrl) {
				throw new Error("Add an image URL or upload an image file.");
			}

			const token = await createToken(
				name,
				symbol,
				resolvedImageUrl,
				description,
				Number(decimal),
				Number(supply)
			);
			setMintedToken(token);
		} catch (error) {
			console.log("mint error", error);
			setError(error?.message || "Unable to mint token");
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="mx-auto w-full max-w-6xl p-4 md:p-6">
			<ConnectWalletPopup
				open={showConnectPopup}
				onClose={() => setShowConnectPopup(false)}
				title="Wallet Required"
				message="Please connect your wallet before creating a mint."
			/>

			<div className="rounded-xl border border-slate-700 bg-slate-900/80 p-4 shadow-sm md:p-5">
				<div className="mb-4">
					<h2 className="text-2xl font-semibold text-slate-100">Manual Mint</h2>
					<p className="mt-1 text-sm text-slate-400">Create a token with your own details and metadata.</p>
				</div>

				<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
					<div>
						<label className="mb-1 block text-sm text-slate-300">Token Name</label>
						<input className="w-full rounded border border-slate-600 bg-slate-900 p-2 text-slate-100" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
					</div>
					<div>
						<label className="mb-1 block text-sm text-slate-300">Symbol</label>
						<input className="w-full rounded border border-slate-600 bg-slate-900 p-2 text-slate-100" placeholder="Symbol" value={symbol} onChange={(e) => setSymbol(e.target.value.toUpperCase())} />
					</div>

					<div className="md:col-span-2">
						<label className="mb-1 block text-sm text-slate-300">Image URL (optional if uploading file)</label>
						<input className="w-full rounded border border-slate-600 bg-slate-900 p-2 text-slate-100" placeholder="https://..." value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
					</div>

					<div className="md:col-span-2">
						<label className="mb-1 block text-sm text-slate-300">Or Upload Image</label>
						<div className="space-y-1 rounded-lg border border-slate-700 bg-slate-950/50 p-2">
							<input
								className="w-full rounded border border-slate-600 bg-slate-900 p-2 text-slate-100"
								type="file"
								accept="image/*"
								onChange={(e) => setImageFile(e.target.files?.[0] || null)}
							/>
							{imageFile && <p className="text-xs text-slate-400">Selected: {imageFile.name}</p>}
						</div>
					</div>

					<div className="md:col-span-2">
						<label className="mb-1 block text-sm text-slate-300">Description</label>
						<input className="w-full rounded border border-slate-600 bg-slate-900 p-2 text-slate-100" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
					</div>

					<div>
						<label className="mb-1 block text-sm text-slate-300">Decimals</label>
						<input className="w-full rounded border border-slate-600 bg-slate-900 p-2 text-slate-100" type="number" placeholder="Decimals" value={decimal} onChange={(e) => setDecimal(e.target.value)} />
					</div>
					<div>
						<label className="mb-1 block text-sm text-slate-300">Initial Supply</label>
						<input className="w-full rounded border border-slate-600 bg-slate-900 p-2 text-slate-100" type="number" placeholder="Supply" value={supply} onChange={(e) => setSupply(e.target.value)} />
					</div>
				</div>

				{error && <p className="mt-3 text-sm text-red-400">{error}</p>}

				<button
					onClick={handleMint}
					disabled={loading}
					className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-60"
				>
					{loading ? "Minting..." : "Create Mint"}
				</button>
			</div>

			{mintedToken && (
				<div className="mt-4 flex justify-center">
					<TokenCard
						name={mintedToken?.metadata?.name}
						symbol={mintedToken?.metadata?.symbol}
						imageUrl={mintedToken?.metadata?.additionalMetadata?.[1]?.[1]}
						mintAccount={mintedToken?.mintKeypair?.publicKey?.toBase58?.()}
						owner={mintedToken?.metadata?.updateAuthority?.toBase58?.() || mintedToken?.metadata?.updateAuthority}
						currentSupply={mintedToken?.mintAmount}
					/>
				</div>
			)}
		</div>
	);
};

export default ManualMint;
