// La app del iPhone va conectada a la base de ITION: sin la clave publicable no se arma.
if (!process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()) {
  console.error('Falta VITE_SUPABASE_PUBLISHABLE_KEY (la clave publicable del proyecto Ition en Supabase).')
  console.error('Para probar sin base: npm run build:ios:demo')
  process.exit(1)
}
