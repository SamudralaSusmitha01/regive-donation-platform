import { useState } from "react";
import { Eye, EyeOff, LogIn, Heart } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();

    // TODO:
    // Call your login API here

    navigate("/dashboard");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center p-5">

      <div className="bg-white shadow-2xl rounded-3xl w-full max-w-md p-8">

        <div className="flex justify-center mb-5">
          <div className="bg-green-100 p-4 rounded-full">
            <Heart className="text-green-700" size={42} />
          </div>
        </div>

        <h1 className="text-3xl font-bold text-center text-green-700">
          Donor Login
        </h1>

        <p className="text-center text-gray-500 mt-2 mb-8">
          Welcome back to ReGive
        </p>

        <form onSubmit={handleLogin} className="space-y-5">

          <div>
            <label className="block mb-2 font-medium">
              Email
            </label>

            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-green-600"
              required
            />
          </div>

          <div>
            <label className="block mb-2 font-medium">
              Password
            </label>

            <div className="relative">

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border rounded-xl px-4 py-3 pr-12 focus:outline-none focus:ring-2 focus:ring-green-600"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-3"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>

            </div>
          </div>

          <div className="text-right">
            <button
              type="button"
              className="text-green-700 hover:underline"
            >
              Forgot Password?
            </button>
          </div>

          <button
            type="submit"
            className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl flex items-center justify-center gap-2"
          >
            <LogIn size={20} />
            Login
          </button>

          <p className="text-center text-gray-500">
            New donor?
            <button
              type="button"
              className="text-green-700 ml-2 hover:underline"
            >
              Register
            </button>
          </p>

        </form>

      </div>

    </div>
  );
}