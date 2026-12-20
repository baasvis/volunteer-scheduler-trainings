import { Fragment } from "react";
import { Bleed, Divider, panda } from "styled-system/jsx";
import { RichText } from "@/components/lexical/rich-text";
import { RadioButtonGroup } from "@/components/ui/radio-button-group";
import { Sheet } from "@/components/ui/sheet";
import type { EventDetails } from "@/lib/services/get-event-details";
import { RoleRadioItems } from "./role-radio-items";

type Props = {
  details?: EventDetails;
  selectedRoleId?: string;
  onSelect: (roleId?: string) => void;
};

export const RolePicker = ({ details, selectedRoleId, onSelect }: Props) => {
  const hasRoles =
    !details ||
    details.roles.docs.length > 0 ||
    details.sections.docs.some((section) => section.roles.docs.length > 0);

  return (
    <>
      <panda.h2 fontSize="xl" fontWeight="semibold" marginBottom="2">
        Select a role
      </panda.h2>
      <RadioButtonGroup.Root
        direction="vertical"
        value={selectedRoleId ?? null}
        onValueChange={(event) => onSelect(event.value ?? undefined)}
        disabled={details === undefined}
      >
        <RoleRadioItems
          details={details}
          roles={details?.roles?.docs.filter((role) => !role.section) ?? []}
        />
        {details?.sections?.docs.map((section) => (
          <Fragment key={section.id}>
            <panda.h3 fontSize="lg" fontWeight="medium" marginTop="4">
              {section.title}
            </panda.h3>

            {section?.description && (
              <Sheet.Description>
                <RichText data={section.description} />
              </Sheet.Description>
            )}

            <RoleRadioItems
              details={details}
              roles={section.roles?.docs ?? []}
            />
          </Fragment>
        ))}
      </RadioButtonGroup.Root>
      {!hasRoles && <NoRolesFound />}
    </>
  );
};

const NoRolesFound = () => (
  <>
    <panda.p py="4">No roles found :(</panda.p>

    <Bleed inline="6">
      <Divider />
    </Bleed>
  </>
);
