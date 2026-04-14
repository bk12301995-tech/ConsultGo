import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import 'bootstrap/dist/css/bootstrap.min.css';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';



const App = () => {
  const [currentPage, setCurrentPage] = useState('dashboard');
  return (
    <div style={{ minHeight: '100vh', overflow: 'hidden' }}>
      <AnimatePresence mode="wait">
        {currentPage === 'login' && (
          <motion.div
            key="login"
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100 }}
            transition={{ duration: 0.4 }}
          >
            <Login setCurrentPage={setCurrentPage} />
          </motion.div>
        )}
        {currentPage === 'signup' && (
          <motion.div
            key="signup"
            initial={{ opacity: 0, x: -100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 100 }}
            transition={{ duration: 0.4 }}
          >
            <Signup setCurrentPage={setCurrentPage} />
          </motion.div>
        )}
        {currentPage === 'dashboard' &&(
          <motion.div
          key="dashboard"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          >
            <Dashboard/>
          </motion.div>
        )
        }
      </AnimatePresence>
    </div>
  );
};

export default App
