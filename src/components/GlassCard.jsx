const GlassCard = ({ children, className = "", ...props }) => (
  <div
    className={`rounded-2xl border border-slate-200/60 bg-white/75 dark:border-white/[0.06] dark:bg-white/[0.05] p-6 surface-card backdrop-blur-md transition-all duration-300 ${className}`}
    {...props}
  >
    {children}
  </div>
);

export default GlassCard;
