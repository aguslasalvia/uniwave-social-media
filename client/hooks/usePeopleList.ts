import { useState } from "react";

import { useToast } from "@/components/ui/toast";
import { UserSummary } from "@/core/User";
import { userService } from "@/services/userService";

/** List of people that can be followed from it. */
export function usePeopleList() {
  const [people, setPeople] = useState<UserSummary[]>([]);
  const { showToast } = useToast();

  const replacePerson = (person: UserSummary) =>
    setPeople((prev) => prev.map((p) => (p.id === person.id ? person : p)));

  const toggleFollow = async (person: UserSummary) => {
    const followed = person.followedByMe;
    // Optimistic update, reverted on failure
    replacePerson({ ...person, followedByMe: !followed });
    try {
      if (followed) {
        await userService.unfollow(person.id);
      } else {
        await userService.follow(person.id);
      }
    } catch {
      replacePerson(person);
      showToast("No se pudo actualizar. Probá de nuevo.", "error");
    }
  };

  return { people, setPeople, toggleFollow };
}
