import { forwardRef } from 'react'

const base =
  'rounded-md px-4 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#355941] disabled:cursor-not-allowed disabled:opacity-60'

const variants = {
  primary: 'bg-[#2f5139] text-white hover:bg-[#24422d]',
  secondary:
    'border border-[#ccd1cc] bg-white text-[#334136] hover:bg-[#f1f3f1]',
  danger: 'bg-[#a12727] text-white hover:bg-[#8a1f1f]',
}

// variant: "primary", "secondary" ya "danger". Baqi props (type, onClick, disabled) seedha button ko jati hain
const Button = forwardRef(function Button({ variant = 'primary', className = '', ...props }, ref) {
  return <button ref={ref} className={`${base} ${variants[variant]} ${className}`} {...props} />
})

export default Button
