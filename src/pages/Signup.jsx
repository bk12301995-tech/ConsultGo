
import React from 'react'
import Signupimage from "../assets/signup.jpg";
import "./Signup.css";

const Signup = ({ setCurrentPage }) => {
  return (
    <div className='signup-container'>
      <div className='signup-left-panel'>
         <img src={Signupimage} alt="Signup illustration" />
         <div className='signup-overlay-text'>
        <h1>Creat your Account </h1>
        <p>Signup to manage the  admin dashboard.</p>
       </div>
        </div>
        <div className='signup-right-panel'>
          <div className='signup-form-box'>
            <h1>Admin SignUp</h1>
            <label >Name</label>
             <input type="text" placeholder='Full Name'className='signup-input-field'/>
             <label >Email</label>
             <input type="email" placeholder='Email'className='signup-input-field'/>
             <label>Password</label>
             <input type="password" placeholder='Password'className='signup-input-field'/>
             <label>Confirm Password</label>
             <input type="password" placeholder='Confirm Password'className='signup-input-field'/>
             <button  className='signup-btn'>Signup</button>
             <p className='login-text'>
              Already have an account? <span onClick={() => setCurrentPage('login')} > Login</span>
             </p>
          </div>
        </div>
    </div>
  )
}

export default Signup
