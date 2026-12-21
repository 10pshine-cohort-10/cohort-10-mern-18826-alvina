// Jest ke liye: modern JS aur JSX ko Node ki samajh mein badalta hai.
// (Vite apna alag tareeqa use karta hai, yeh file sirf Jest ke kaam aati hai)
module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    ['@babel/preset-react', { runtime: 'automatic' }],
  ],
  // Vite ka import.meta.env.VITE_API_URL Jest mein process.env.VITE_API_URL ban jata hai
  plugins: ['babel-plugin-transform-vite-meta-env'],
}
