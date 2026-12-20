import { forwardRef } from 'react'

const TextField = forwardRef(function TextField({ id, label, ...inputProps }, ref) {
  return (
    <div className="mt-4">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-[#3f463f]">
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        className="w-full rounded-md border border-[#cbd0cb] bg-white px-3 py-2 text-base text-[#20251f] placeholder:text-[#949994] focus:border-[#355941] focus:outline-none focus:ring-1 focus:ring-[#355941]"
        {...inputProps}
      />
    </div>
  )
})

export default TextField
