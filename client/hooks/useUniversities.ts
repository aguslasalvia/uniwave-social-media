import { useEffect, useState } from "react";

import { useToast } from "@/components/ui/toast";
import { University } from "@/core/University";
import { universityService } from "@/services/universityServices";

/** The universities to choose from, loaded the first time they are needed. */
export function useUniversities(needed: boolean) {
  const [universities, setUniversities] = useState<University[]>();
  const { showToast } = useToast();

  useEffect(() => {
    if (!needed || universities) return;
    universityService
      .getAllActiveUniversities()
      .then((response) => setUniversities(response ?? []))
      .catch(() =>
        showToast("No se pudieron cargar las universidades", "error"),
      );
  }, [needed, showToast, universities]);

  return universities;
}
