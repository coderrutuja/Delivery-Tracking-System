export default function AppBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -top-32 -right-32 h-[40rem] w-[40rem] rounded-full blur-3xl opacity-25" style={{background:'radial-gradient(closest-side,#f7de4f,transparent 70%)'}} />
      <div className="absolute -bottom-24 -left-24 h-[36rem] w-[36rem] rounded-full blur-3xl opacity-20" style={{background:'radial-gradient(closest-side,#4bfa6e,transparent 70%)'}} />
      <div className="absolute top-1/3 left-1/4 -translate-x-1/2 -translate-y-1/2 h-[28rem] w-[28rem] rounded-full blur-3xl opacity-15" style={{background:'radial-gradient(closest-side,#624828,transparent 70%)'}} />
    </div>
  );
}
