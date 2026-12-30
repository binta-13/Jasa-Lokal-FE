"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useNotify } from "@/components/ui/use-notify";
import { useApplyProvider, useUpdateMyProvider, type MyProvider } from "@/lib/api/provider";

import { providerProfileFormSchema, type ProviderProfileFormValues } from "./provider-schemas";

type ProviderProfileFormProps = {
  profile?: MyProvider;
  /** Isian terbaru untuk pratinjau; fungsinya harus stabil antar-render. */
  onDraftChange: (draft: ProviderProfileFormValues) => void;
};

/** Tanpa `profile`: form daftar jadi provider. Dengan `profile`: edit profil. */
export function ProviderProfileForm({ profile, onDraftChange }: ProviderProfileFormProps) {
  const notify = useNotify();
  const applyMutation = useApplyProvider();
  const updateMutation = useUpdateMyProvider();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProviderProfileFormValues>({
    resolver: zodResolver(providerProfileFormSchema),
    mode: "onTouched",
    values: { displayName: profile?.displayName ?? "", city: profile?.city ?? "", bio: profile?.bio ?? "" },
  });

  const [displayName, city, bio] = useWatch({ control, name: ["displayName", "city", "bio"] });
  useEffect(() => onDraftChange({ displayName, city, bio }), [displayName, city, bio, onDraftChange]);

  const onSubmit = async (values: ProviderProfileFormValues) => {
    try {
      if (profile) {
        await updateMutation.mutateAsync(values);
        notify.success("Profil disimpan");
      } else {
        await applyMutation.mutateAsync({ ...values, bio: values.bio || undefined });
        notify.success("Pendaftaran terkirim", "Profil provider Anda menunggu verifikasi admin.");
      }
    } catch (error) {
      notify.error("Gagal menyimpan profil", error);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
        <Input
          label="Nama tampilan"
          helperText="Nama usaha atau nama Anda yang dilihat customer."
          size="lg"
          shape="soft"
          required
          error={errors.displayName?.message}
          {...register("displayName")}
        />
        <Input
          label="Kota"
          autoComplete="address-level2"
          size="lg"
          shape="soft"
          required
          error={errors.city?.message}
          {...register("city")}
        />
      </div>
      <Textarea
        label="Bio"
        helperText="Ceritakan pengalaman dan keahlian Anda (opsional)."
        shape="soft"
        error={errors.bio?.message}
        {...register("bio")}
      />
      <Button
        type="submit"
        size="lg"
        shape="pill"
        className="w-full sm:w-auto"
        loading={isSubmitting}
        disabled={Boolean(profile) && !isDirty}
      >
        {profile ? "Simpan profil" : "Daftar jadi provider"}
      </Button>
    </form>
  );
}
