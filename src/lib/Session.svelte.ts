import { writable } from "svelte/store";
import PocketBase from "pocketbase";

export class SessionStore {
  currentUser = $state<any>(null);
  theme = $state<"dark" | "light">("dark");
  pocketbaseUrl = $state("http://127.0.0.1:8090");
  isPbLive = $state(false);
  isAuthModalOpen = $state(false);

  constructor() {
    if (typeof window !== "undefined") {
      // Load saved theme
      const savedTheme = localStorage.getItem("modus-theme");
      if (savedTheme === "light" || savedTheme === "dark") {
        this.theme = savedTheme;
      } else {
        const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        this.theme = prefersDark ? "dark" : "light";
      }
      document.documentElement.setAttribute("data-theme", this.theme);

      // Restore PocketBase user session
      const pb = new PocketBase(this.pocketbaseUrl);
      if (pb.authStore.isValid && pb.authStore.model) {
        this.currentUser = pb.authStore.model;
      }
    }
  }

  applyTheme(newTheme: "dark" | "light") {
    this.theme = newTheme;
    if (typeof window !== "undefined") {
      document.documentElement.setAttribute("data-theme", newTheme);
      localStorage.setItem("modus-theme", newTheme);
    }
  }

  toggleTheme() {
    this.applyTheme(this.theme === "dark" ? "light" : "dark");
  }

  signOut() {
    this.currentUser = null;
    if (typeof window !== "undefined") {
      const pb = new PocketBase(this.pocketbaseUrl);
      pb.authStore.clear();
    }
    console.log("[SessionStore] Signed out.");
  }
}

export const session = new SessionStore();
