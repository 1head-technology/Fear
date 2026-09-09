import { AxiosError } from "axios";
import { http } from "../src/api/http.ts";

export function installHttpStub() {
    const requests = [];
    let pending = { data: null, status: 200 };

    http.defaults.adapter = async (config) => {
        requests.push(config);

        const response = {
            data: pending.data,
            status: pending.status,
            statusText: "",
            headers: {},
            config,
        };

        if (pending.status >= 400) {
            throw new AxiosError(
                `Request failed with status code ${pending.status}`,
                AxiosError.ERR_BAD_REQUEST,
                config,
                null,
                response,
            );
        }

        return response;
    };

    return {
        requests,
        reply(data, status = 200) {
            pending = { data, status };
        },
    };
}
