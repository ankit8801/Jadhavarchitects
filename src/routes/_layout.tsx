import { createFileRoute } from "@tanstack/react-router";
import MainLayout from "@/layout/MainLayout";

// Pathless layout route: applies Navbar, Footer, and page transitions to the public pages.
export const Route = createFileRoute("/_layout")({ component: MainLayout });
