try {
  process.loadEnvFile();
} catch {
  // no .env file: the environment supplies the settings
}
