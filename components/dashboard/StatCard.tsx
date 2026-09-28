type StatCardProps = {
  label: string;
  amount: string;
  change: string;
  onClick?: () => void;
};

export default function StatCard({
  label,
  amount,
  change,
  onClick,
}: StatCardProps) {
  return (
    <div 
      onClick={onClick} 
      className="border border-zinc-800 bg-black/85 p-5 transition hover:border-red-600/70">
      <p className="font-orbitron text-xs uppercase tracking-wider text-red-500">
        {label}
      </p>

      <p className="mt-4 text-3xl font-bold">
        {amount}
      </p>

      <p className="mt-3 text-sm text-zinc-500">
        {change}
      </p>

      <div className="mt-6 h-[2px] bg-gradient-to-r from-red-600 via-red-500 to-transparent" />
    </div>
  );
}