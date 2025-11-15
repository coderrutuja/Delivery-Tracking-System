export default function Card({ className = '', children }) {
  return (
    <div className={`card p-8 ${className}`}>
      {children}
    </div>
  );
}
