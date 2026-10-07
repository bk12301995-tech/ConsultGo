import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import loginimage from "../assets/login.jpg";
import "./Login.css";
import { supabase } from "../supabase";
import { setUser, setRole } from "../redux/slices/HomeDataSlice";

const Signup = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignup = async () => {
    setError("");

    if (!name || !email || !password || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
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

    // const { error: profileError } = await supabase
    //   .from("profiles")
    //   .insert({
    //     id: data.user.id,
    //     full_name: name,
    //     role: "admin", 
    //   });

    setLoading(false);

    // if (profileError) {
    //   setError("Account created, but profile setup failed: " + profileError.message);
    //   return;
    // }

    if (data.session) {
      dispatch(setUser(data.user));
      dispatch(setRole("admin"));
      navigate("/");
    } else {
      setError("Signup successful! Please check your email to confirm your account, then log in.");
    }
  };

  return (
    <div className="login-container">
      <div className="left-panel">
        <img src={loginimage} alt="Signup illustration" />
        <div className="overlay-text">
          <h1>Join Us!</h1>
          <p>Create an admin account to manage the admin dashboard.</p>
          <button className="learn-btn">Learn More</button>
        </div>
      </div>

      <div className="right-panel">
        <div className="login-form-box">
          <h1>Admin Sign Up</h1>

          {error && <p className="error-text">{error}</p>}

          <label htmlFor="name">Full Name</label>
          <input
            id="name"
            type="text"
            placeholder="Enter your full name"
            className="input-field"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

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
            placeholder="Create a password"
            className="input-field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <label htmlFor="confirmPassword">Confirm Password</label>
          <input
            id="confirmPassword"
            type="password"
            placeholder="Confirm your password"
            className="input-field"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />

          <button onClick={handleSignup} className="login-btn" disabled={loading}>
            {loading ? "Creating account..." : "Sign Up"}
          </button>

          <p className="signup-link">
            Already have an admin account?{" "}
            <span onClick={() => navigate("/")}>Login</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Signup;