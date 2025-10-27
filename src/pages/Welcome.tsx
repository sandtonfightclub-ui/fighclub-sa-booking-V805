import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { LogIn, Calendar, Users, Dumbbell, Shield, CheckCircle } from 'lucide-react'

const Welcome: React.FC = () => {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [loginData, setLoginData] = useState({
    email: '',
    password: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loginSuccess, setLoginSuccess] = useState(false)

  // Apply dark theme for welcome page
  React.useEffect(() => {
    document.body.classList.add('dark-theme');
    return () => {
      document.body.classList.remove('dark-theme');
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      await login(loginData.email, loginData.password, 'member')
      setLoginSuccess(true)
      // Redirect to member dashboard after short delay
      setTimeout(() => {
        navigate('/member-dashboard')
      }, 2000)
    } catch (err) {
      console.error('Login error:', err)
      setError(err instanceof Error ? err.message : 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setLoginData(prev => ({ ...prev, [field]: value }))
    setError(null)
  }

  if (loginSuccess) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg max-w-md w-full mx-4 text-center">
          <div className="text-green-600 text-5xl mb-4">
            <CheckCircle className="w-16 h-16 mx-auto" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Login Successful!</h2>
          <p className="text-gray-600 mb-4">
            Redirecting you to your member portal...
          </p>
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-5xl font-bold text-red-600 mb-4">Welcome to FightClub</h1>
            <p className="text-2xl text-gray-300 mb-2">Let's book your first session</p>
            <p className="text-gray-400">
              Your membership is now active. Access your member portal to start booking classes and training sessions.
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-12 items-start">
            {/* Left Side - Login Form */}
            <div className="bg-gray-900 p-8 rounded-lg border border-gray-700">
              <div className="flex items-center space-x-3 mb-6">
                <LogIn className="w-6 h-6 text-red-500" />
                <h2 className="text-2xl font-bold text-white">Member Portal Login</h2>
              </div>
              
              <p className="text-gray-300 mb-6">
                Use your email and the password you created during signup to access your member portal.
              </p>

              {error && (
                <div className="bg-red-600 text-white p-4 rounded-lg mb-6 flex items-center space-x-2">
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Email Address</label>
                  <input
                    type="email"
                    value={loginData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                    placeholder="your.email@example.com"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Password</label>
                  <input
                    type="password"
                    value={loginData.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                    placeholder="Your password"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || !loginData.email || !loginData.password}
                  className={`w-full flex items-center justify-center space-x-2 px-6 py-3 rounded-lg font-medium ${
                    loading || !loginData.email || !loginData.password
                      ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                      : 'bg-red-600 hover:bg-red-700 text-white'
                  }`}
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      <span>Signing In...</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-5 h-5" />
                      <span>Access Member Portal</span>
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 pt-6 border-t border-gray-700">
                <p className="text-gray-400 text-sm text-center">
                  Having trouble? Contact our support team for assistance.
                </p>
              </div>
            </div>

            {/* Right Side - What's Next */}
            <div className="space-y-6">
              <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
                <h3 className="text-xl font-bold text-white mb-4 flex items-center space-x-2">
                  <Calendar className="w-5 h-5 text-red-500" />
                  <span>What's Next?</span>
                </h3>
                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-red-600 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0 mt-0.5">1</div>
                    <div>
                      <h4 className="font-semibold text-white">Login to Member Portal</h4>
                      <p className="text-gray-300 text-sm">Use the form on the left to access your member dashboard</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-red-600 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0 mt-0.5">2</div>
                    <div>
                      <h4 className="font-semibold text-white">Book Your First Session</h4>
                      <p className="text-gray-300 text-sm">Choose from personal training, group classes, or open gym sessions</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-red-600 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0 mt-0.5">3</div>
                    <div>
                      <h4 className="font-semibold text-white">Start Your Journey</h4>
                      <p className="text-gray-300 text-sm">Meet your trainers and begin achieving your fitness goals</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-r from-red-600 to-red-500 p-6 rounded-lg">
                <h3 className="text-xl font-bold text-white mb-4 flex items-center space-x-2">
                  <Shield className="w-5 h-5" />
                  <span>7-Day Satisfaction Guarantee</span>
                </h3>
                <p className="text-red-100 text-sm leading-relaxed">
                  Remember, you have 7 days to try out FightClub risk-free. If you're not completely satisfied, 
                  you can cancel through the member portal with no questions asked and no charge.
                </p>
              </div>

              <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
                <h3 className="text-xl font-bold text-white mb-4 flex items-center space-x-2">
                  <Users className="w-5 h-5 text-red-500" />
                  <span>Available at All Locations</span>
                </h3>
                <p className="text-gray-300 text-sm mb-3">
                  Your membership gives you access to all FightClub SA locations:
                </p>
                <div className="grid grid-cols-2 gap-2 text-sm text-gray-400">
                  <div>• Bassonia Fight Club</div>
                  <div>• Bellairs Fight Club</div>
                  <div>• Boskruin Fight Club</div>
                  <div>• Boxburg Fight Club</div>
                  <div>• Bryanston Fight Club</div>
                  <div>• Cape Road Fight Club</div>
                  <div>• Centurion Fight Club</div>
                  <div>• Durbanville Fight Club</div>
                  <div>• Menlyn Fight Club</div>
                  <div>• Morningside Fight Club</div>
                  <div>• Midrand Fight Club</div>
                  <div>• Umhlanga Fight Club</div>
                  <div>• Victory Park Fight Club</div>
                </div>
              </div>

              <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
                <h3 className="text-xl font-bold text-white mb-4 flex items-center space-x-2">
                  <Dumbbell className="w-5 h-5 text-red-500" />
                  <span>Need Help Getting Started?</span>
                </h3>
                <p className="text-gray-300 text-sm mb-4">
                  Our team is here to help you make the most of your membership.
                </p>
                <div className="space-y-2 text-sm">
                  <div className="text-gray-400">• Visit any location for a tour and orientation</div>
                  <div className="text-gray-400">• Ask staff about beginner-friendly classes</div>
                  <div className="text-gray-400">• Download our mobile app for easy booking</div>
                  <div className="text-gray-400">• Contact support for any questions</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Welcome