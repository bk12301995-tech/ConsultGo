import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import loginimage from "../assets/login.jpg";
import "./Login.css";
import { supabase } from "../supabase";
import { setUser, setRole } from "../redux/slices/HomeDataSlice"; 

const Login = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError("");

    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
      options: {
        data: {
          role: 'admin' // Custom metadata property
        }
      }
    });

    if (error) {
      setLoading(false);
      setError(error.message);
      return;
    }

    // const { data: profile, error: profileError } = await supabase
    //   .from("profiles")
    //   .select("role, full_name")
    //   .eq("id", data.user.id)
    //   .single();

   setLoading(false);

dispatch(setUser(data.user));

const role = data.user.user_metadata?.role;

dispatch(setRole(role));

navigate("/");
  };

  return (
    <div className="login-container">
      <div className="left-panel">
        <img src={loginimage} alt="Login illustration" />
        <div className="overlay-text">
          <h1>Welcome Back!</h1>
          <p>Login as an admin to manage the admin dashboard.</p>
          <button className="learn-btn">Learn More</button>
        </div>
      </div>

      <div className="right-panel">
        <div className="login-form-box">
          <h1>Admin Login</h1>

          {error && <p className="error-text">{error}</p>}

          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            placeholder="Enter your email"
            className="input-field"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="Enter your password"
            className="input-field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <div className="remember-forgot">
            <div className="remember-me">
              <input
                type="checkbox"
                id="remember"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <label htmlFor="remember">Remember Me</label>
            </div>
            <div className="forgot-password">
              <span>Forgot Password?</span>
            </div>
          </div>

          <button onClick={handleLogin} className="login-btn" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>

          <p className="signup-link">
            Don't have an admin account?{" "}
            <span onClick={() => navigate("/signup")}>Sign Up</span>
          </p>
        </div>
      </div>
    </div>
  );
};
export default Login;