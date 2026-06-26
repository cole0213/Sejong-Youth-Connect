"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export interface Me {
  id: string;
  nickname: string;
  email: string;
  gender?: string;
  birthDate: string;
  purposeCodes: string[];
  interestTags: string[];
  regionId?: string;
  locationShareOn: boolean;
  badges: string[];
  age?: number;
}

export function useMe(redirect = true) {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    let active = true;
    fetch("/api/me")
      .then(async (r) => {
        if (!active) return;
        if (r.ok) {
          const d = await r.json();
          setMe(d.user);
        } else if (redirect) {
          router.replace("/login");
        }
        setLoading(false);
      })
      .catch(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [redirect, router]);

  return { me, loading };
}
