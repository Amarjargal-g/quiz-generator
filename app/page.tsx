"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function Home() {
  const { user, isLoaded } = useUser();
  const { redirectToSignIn } = useClerk();
  const router = useRouter();

  useEffect(() => {
    try {
      if (!isLoaded) return;

      if (user) {
        router.push("/dashboard");
      } else {
        redirectToSignIn();
      }
    } catch (error) {
      console.log(error);
    }
  }, [user, isLoaded, router]);
  return <div></div>;
}
