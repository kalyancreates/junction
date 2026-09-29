"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { saveJoinState } from "@/lib/session";
import { GENDERS, MAX_NICKNAME_LENGTH, type Gender } from "@/types";

const GENDER_LABELS: Record<Gender, string> = {
  male: "Male",
  female: "Female",
  unspecified: "Prefer not to say",
};

export function JoinForm() {
  const router = useRouter();
  const [nickname, setNickname] = useState("");
  const [gender, setGender] = useState<Gender>("unspecified");
  const [error, setError] = useState("");

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = nickname.trim();
    if (!trimmed) {
      setError("Enter a nickname.");
      return;
    }
    saveJoinState({ nickname: trimmed, gender });
    router.push("/rooms");
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <label className="flex flex-col gap-2">
        <span className="text-sm text-stone-400">Nickname</span>
        <input
          value={nickname}
          maxLength={MAX_NICKNAME_LENGTH}
          onChange={(event) => setNickname(event.target.value)}
          className="h-12 rounded-xl border border-stone-800 bg-stone-900 px-4 outline-none focus:border-amber-500"
          autoComplete="nickname"
          required
        />
      </label>
      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm text-stone-400">Gender</legend>
        {GENDERS.map((value) => (
          <label key={value} className="flex items-center gap-3 text-stone-200">
            <input
              type="radio"
              name="gender"
              value={value}
              checked={gender === value}
              onChange={() => setGender(value)}
            />
            {GENDER_LABELS[value]}
          </label>
        ))}
      </fieldset>
      {error ? <p className="text-sm text-red-400">{error}</p> : null}
      <button
        type="submit"
        className="h-12 rounded-full bg-amber-500 font-medium text-stone-950 hover:bg-amber-400"
      >
        Continue
      </button>
    </form>
  );
}
