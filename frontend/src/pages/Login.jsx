import "./Login.css";

const oauthErrorMessages = {
  authorization_denied: "GitHub authorization was canceled or denied.",
  configuration:
    "GitHub sign-in is not configured. Check the backend OAuth app settings.",
  database_unavailable:
    "The database is unavailable. Check the backend connection and MongoDB Atlas network access list.",
  database_save:
    "GitHub authorized the app, but DevPilot could not save your account. Check the database connection.",
  github_profile:
    "GitHub rejected the access token. Verify the OAuth app credentials and try again.",
  invalid_callback: "The GitHub sign-in response was incomplete. Please try again.",
  token_exchange:
    "GitHub rejected the OAuth app credentials or authorization code. Verify the client ID, client secret, and callback URL.",
};

function Login() {
  const oauthError = new URLSearchParams(window.location.search).get("oauth_error");

  const handleGithubLogin = () => {
    window.location.href = "http://localhost:5000/auth/github";
  };

  return (
    <div className="login-page">
      <h1>🚀 DevPilot</h1>
      <p>Your AI Engineering Assistant</p>

      <div className="login-card">
        <p>Connect your GitHub account</p>
        {oauthError && (
          <p className="oauth-error" role="alert">
            {oauthErrorMessages[oauthError] || "GitHub sign-in failed. Please try again."}
          </p>
        )}
        <button className="github-btn" onClick={handleGithubLogin}>
          Continue with GitHub
        </button>
      </div>
    </div>
  );
}

export default Login;