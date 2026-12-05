"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { errorMessage } from "@/components/features/dashboard/query-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { useApplyProvider, useUpdateMyProvider, type MyProvider } from "@/lib/api/provider";

import { providerProfileFormSchema, type ProviderProfileFormValues } from "./provider-schemas";

/** Tanpa `profile`: form daftar jadi provider. Dengan `profile`: edit profil. */
export function ProviderProfileForm({ profile }: { profile?: MyProvider }) {
  const { toast } = useToast();
  const applyMutation = useApplyProvider();
  const updateMutation = useUpdateMyProvider();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProviderProfileFormValues>({
    resolver: zodResolver(providerProfileFormSchema),
    mode: "onTouched",
    values: { displayName: profile?.displayName ?? "", city: profile?.city ?? "", bio: profile?.bio ?? "" },
  });

  const onSubmit = async (values: ProviderProfileFormValues) => {
    try {
      if (profile) {
        await updateMutation.mutateAsync(values);
        toast({ variant: "success", title: "Profil disimpan" });
      } else {
        await applyMutation.mutateAsync({ ...values, bio: values.bio || undefined });
        toast({
          variant: "success",
          title: "Pendaftaran terkirim",
          description: "Profil provider Anda menunggu verifikasi admin.",
        });
      }
    } catch (error) {
      toast({ variant: "error", title: "Gagal menyimpan profil", description: errorMessage(error) });
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Input
        label="Nama tampilan"
        helperText="Nama usaha atau nama Anda yang dilihat customer."
        required
        error={errors.displayName?.message}
        {...register("displayName")}
      />
      <Input
        label="Kota"
        autoComplete="address-level2"
        required
        error={errors.city?.message}
        {...register("city")}
      />
      <Textarea
        label="Bio"
        helperText="Ceritakan pengalaman dan keahlian Anda (opsional)."
        error={errors.bio?.message}
        {...register("bio")}
      />
      <Button type="submit" loading={isSubmitting} disabled={Boolean(profile) && !isDirty}>
        {profile ? "Simpan profil" : "Daftar jadi provider"}
      </Button>
    </form>
  );
}
