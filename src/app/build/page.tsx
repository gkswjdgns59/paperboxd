import type { Metadata } from "next";
import Builder from "./Builder";

export const metadata: Metadata = {
  title: "Build your Favorite Four · Paperboxd",
};

export default function BuildPage() {
  return <Builder />;
}
