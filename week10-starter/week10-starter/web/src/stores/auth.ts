import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { authApi } from "../api/auth";
import { setAuthToken, setUnauthorizedHandler } from "../api/http";
import type { Credentials, RegisterInput, User } from "../types";



const TOKEN_KEY = "campus-events-token";

export const useAuthStore = defineStore("auth", () => {
  const token = ref<string | null>(localStorage.getItem(TOKEN_KEY));
  const user = ref<User | null>(null);

  const isLoggedIn = computed(() => token.value !== null);
  const isOrganiser = computed(() => user.value?.role === "ORGANISER");

  function setToken(value: string | null) {
    token.value = value;
    setAuthToken(value);
    if (value) localStorage.setItem(TOKEN_KEY, value);
    else localStorage.removeItem(TOKEN_KEY);
  }

  async function login(credentials: Credentials) {
    const res = await authApi.login(credentials);
    setToken(res.accessToken);
    user.value = res.user;
  }


  async function register(input: RegisterInput) {
    await authApi.register(input);
    await login({ email: input.email, password: input.password });
  }

  function logout() {
    setToken(null);
    user.value = null;
  }



  async function restore() {
    if (!token.value) return;
    setAuthToken(token.value);
    try {
      user.value = await authApi.me();
    } catch {
      logout();
    }
  }

  setUnauthorizedHandler(logout);

  return { token, user, isLoggedIn, isOrganiser, login, register, logout, restore };
});
