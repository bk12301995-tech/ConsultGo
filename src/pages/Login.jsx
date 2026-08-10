import React from "react";
import {  useNavigate } from "react-router-dom";
import loginimage from "../assets/login.jpg";
import "./Login.css";

const Login = () => {
  const navigate = useNavigate();
  const  handleLogin = () =>{
    navigate("/dashboard");
  };

  return (
    <div className='login-container'>
      <div className='left-panel'>
          <img src={loginimage} alt="Login illustration" />
          <div className='overlay-text'>
        <h1>Welcome Back!</h1>
        <p>Login as an admin to manage the admin dashboard. </p>
        <button className='learn-btn'>Learn More</button>
        </div>
        </div>
        <div className='right-panel'>
          <div className='login-form-box'>
          <h1>Admin Login</h1>
          <label >Email</label>
          <input type="email" placeholder='Enter your email' className='input-field'/>
          <label >Password</label>
          <input type="password" placeholder='Enter your password' className='input-field'/>
          <div className='remember-forgot'>
          <div className='remember-me'>
          <input type="checkbox" id='remember'/>
          <label htmlFor="remember">RememberMe</label>
          </div>
          <div className='forgot-password'>
            <span>Forgot Password?</span>
          </div>
          </div>
          <button onClick={handleLogin} className='login-btn' >
            Login 
          </button>
              </div> 
          </div>
      
    </div>
  )
}

export default Login;
