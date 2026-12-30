import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'gold';
  isLoading?: boolean;
}

const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  isLoading = false, 
  className = '', 
  disabled,
  ...props 
}) => {
  const baseStyles = "px-4 py-2.5 rounded-xl font-semibold transition-all duration-200 flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#000000] disabled:opacity-50 disabled:cursor-not-allowed select-none tracking-wide text-xs sm:text-sm";
  
  // Aetheris Forensic & Strategic Advantage Theme Variants
  const variants = {
    primary: "bg-[#FFD700] hover:bg-[#F5CC00] text-[#000000] font-bold shadow-lg shadow-[#FFD700]/20 hover:shadow-[#FFD700]/30 focus:ring-[#FFD700] active:scale-[0.98]",
    gold: "bg-gradient-to-r from-[#FFD700] to-[#E6C200] hover:from-[#FFE033] hover:to-[#FFD700] text-[#000000] font-black uppercase tracking-wider shadow-lg shadow-[#FFD700]/25 focus:ring-[#FFD700]",
    secondary: "bg-[#0A0A0A] border border-[#3A4750] hover:border-[#52616D] hover:bg-[#1A1A1A] text-slate-300 hover:text-white focus:ring-[#3A4750]",
    outline: "border border-[#3A4750] text-slate-300 hover:border-[#FFD700]/60 hover:text-[#FFD700] hover:bg-[#FFD700]/5 focus:ring-[#FFD700]",
    danger: "bg-[#CC0000]/15 border border-[#CC0000]/40 text-red-200 hover:bg-[#CC0000] hover:text-white hover:border-[#CC0000] focus:ring-[#CC0000] shadow-sm hover:shadow-[#CC0000]/30"
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <>
          <svg className="animate-spin -ml-1 h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="font-mono-tech tracking-normal text-xs uppercase">Processing...</span>
        </>
      ) : children}
    </button>
  );
};

export default Button;
