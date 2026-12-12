import { createMemo, createStore, reconcile } from "solid-js";
import type { Translator } from "~/i18n";
import { getDivisions } from "~/lib/api/endpoints/public/locations.api";
import { createBuyerAddressForm, validateBuyerAddressForm, type BuyerAddressFormState } from "~/lib/addresses/buyer-address-form";

export function useBuyerAddressForm(t: Translator) {
    const [form, setForm] = createStore<BuyerAddressFormState>(createBuyerAddressForm());
    const [errors, setErrors] = createStore<Record<string, string | undefined>>({});

    const getErrorMessage = (error: string | undefined): string | undefined => {
        if (!error) return undefined;
        if (error.includes(".") && error.startsWith("buyer.")) {
            return t(error);
        }
        return error;
    };

    const handleInput = (field: Exclude<keyof BuyerAddressFormState, "isDefault">) =>
        (e: InputEvent) => {
            const target = e.target as HTMLInputElement;
            setForm((draft) => { draft[field] = target.value; });
            if (errors[field]) {
                setErrors((draft) => { draft[field] = undefined; });
            }
        };

    const divisions = createMemo(() => getDivisions(), {
        deferStream: true,
    });

    const selectedDivision = createMemo(() =>
        divisions()?.find((d) => d.id === form.divisionId)
    );

    const districtOptions = createMemo(() =>
        selectedDivision()?.districts.map((d) => ({
            value: d.id,
            label: d.name,
        })) ?? []
    );

    const handleDivisionChange = (id: string) => {
        setForm((draft) => { draft["divisionId"] = id; draft["districtId"] = ""; });
        setErrors((draft) => { draft["division"] = undefined; draft["district"] = undefined; });
    };

    const validate = () => {
        const { dto, fieldErrors } = validateBuyerAddressForm(form);
        const division = selectedDivision();
        if (dto && (!division || !division.districts.some(district => district.id === dto.districtId))) {
            fieldErrors.district = "buyer.addresses.validation.districtRequired";
        }
        setErrors(reconcile(fieldErrors));
        return Object.keys(fieldErrors).length ? null : dto;
    };

    return { form, setForm, errors, setErrors, getErrorMessage, handleInput, divisions, districtOptions, handleDivisionChange, validate };
}

export type BuyerAddressFormController = ReturnType<typeof useBuyerAddressForm>;
