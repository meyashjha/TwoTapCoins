import { Link } from "react-router-dom";

const featureCards = [
	{
		title: "⚡ AI Instant Mint",
		description:
			"Two taps. AI generates name, symbol, supply, and image. Your token is minted on Solana with full authority in your wallet.",
		route: "/ai-mint",
		cta: "Generate Token",
	},
	{
		title: "🎛 Manual Mint",
		description:
			"Full control mode. Customize name, ticker, decimals, supply, metadata, and upload your own token image.",
		route: "/manual-mint",
		cta: "Mint Manually",
	},
	{
		title: "💰 Your Holdings",
		description:
			"View your SOL and token balances with metadata. Send SOL or tokens instantly from one dashboard.",
		route: "/your-holdings",
		cta: "Open Portfolio",
	},
	{
		title: "🛠 Manage Your Tokens",
		description:
			"See tokens where your wallet is mint authority. Mint more supply or manage distribution directly.",
		route: "/your-tokens",
		cta: "Manage Tokens",
	},
	{
		title: "📜 Transactions",
		description:
			"Track wallet activity with parsed transaction types and token action breakdown.",
		route: "/your-transactions",
		cta: "View History",
	},
];

const Landing = () => {
	return (
		<div className="mx-auto w-full max-w-6xl p-4 md:p-6">
			<div className="rounded-xl border border-slate-700 bg-slate-900/80 p-6 shadow-sm">

				<h1 className="text-3xl font-bold text-slate-100">
					Create a Solana Token in Two Taps
				</h1>

				<p className="mt-3 max-w-3xl text-sm text-slate-300">
					One tap to connet your wallet.<br/>
                    One Tap to generate token. 
				</p>

				<div className="mt-5 flex flex-wrap gap-2">
					<Link
						to="/ai-mint"
						className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
					>
						🚀 Generate in 2 Taps
					</Link>
					<Link
						to="/manual-mint"
						className="rounded-lg border border-slate-600 bg-slate-900 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800"
					>
						Manual Mode
					</Link>
				</div>
			</div>

			<div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
				{featureCards.map((item) => (
					<div
						key={item.title}
						className="rounded-xl border border-slate-700 bg-slate-900/80 p-4 shadow-sm transition hover:border-blue-500"
					>
						<h2 className="text-base font-semibold text-slate-100">
							{item.title}
						</h2>
						<p className="mt-2 text-sm text-slate-300">
							{item.description}
						</p>
						<Link
							to={item.route}
							className="mt-4 inline-block rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
						>
							{item.cta}
						</Link>
					</div>
				))}
			</div>
		</div>
	);
};

export default Landing;