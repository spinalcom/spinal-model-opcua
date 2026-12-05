import { Ptr, Str } from "spinal-core-connectorjs_type";
import { IServer, INetwork } from "./interfaces";
import axios from "axios";
import axiosRetry from 'axios-retry';
import * as spinalCore from "spinal-core-connectorjs_type";

export function _formatNetwork(network: INetwork): INetwork {
	network.gateways = network.gateways.map(el => _formatServer(el));
	return network;
}

export function _formatServer(server: IServer) {
	let endpoint = server?.endpoint || "";

	if (endpoint.substring(0, 1) !== "/") endpoint = `/${endpoint}`;
	if (endpoint.substring(endpoint.length - 1) === "/") endpoint = endpoint.substring(0, endpoint.length - 1);

	if (!server) server = { endpoint: "" } as any;

	server.endpoint = endpoint;
	return server
}

export function convertToBase64(tree: any): string {
	return Buffer.from(JSON.stringify(tree)).toString("base64");
}


/**
 * The session of the connection for a file read (X-Spinal-Session), for the hubs that ask for it (SpinalHub 4.3.0 and
 * later with --files-need-session): given by pathFileRequest of spinal-core-connectorjs 2.6.0 and later. With an older
 * connector, or no connection yet, no header: the request is the same as before.
 */
function hubFileHeaders(serverId: number | undefined): { [name: string]: string } {
	const pathFileRequest = (spinalCore as any).pathFileRequest;
	if (typeof pathFileRequest !== "function" || serverId === undefined) return {};
	try {
		return pathFileRequest(serverId).headers || {};
	} catch (e) {
		return {};
	}
}

export function getPathData(dynamicId: number, hubUrl: string = "") {
	const path = `${hubUrl}/sceen/_?u=${dynamicId}`;
	const client = axios.create({ baseURL: hubUrl });
	axiosRetry(client, { retries: 3, retryDelay: axiosRetry.exponentialDelay });
	return client.get(path, { responseType: 'arraybuffer', headers: hubFileHeaders(dynamicId) }).then((response) => {
		// return Buffer.from(response.data);
		return new Uint8Array(response.data);
	});
}

export function waitModelReady(model: Ptr) {
	return new Promise((resolve, reject) => {
		model.load((path) => {
			// if (!path) return resolve(true);

			const delay = 3000;
			const intervalTime = 300;
			let time = 0;

			const wait = () => {
				setTimeout(() => {
					const remaining = path?.remaining?.get();

					if (remaining == 0 || time >= delay) {
						resolve(true);
					} else {
						time += intervalTime;
						wait();
					}
				}, intervalTime);
			};

			wait();
		});
	});
}

export function loadPtr(ptr: spinal.Ptr | spinal.Pbr): Promise<any> {
	return new Promise((resolve, reject) => {
		try {
			ptr.load((data) => resolve(data));
		} catch (error) {
			reject(error);
		}
	});
}

// export function waitModelReady(model: Str) {
// 	const delay = 3000;
// 	const intervalTime = 300;

// 	return new Promise((resolve) => {
// 		let time = 0;

// 		const wait = () => {
// 			setTimeout(() => {
// 				const text = model.get();
// 				//@ts-ignore
// 				if ((text && text.length > 0) || time >= delay) {
// 					resolve(true);
// 				} else {
// 					time += intervalTime;
// 					wait();
// 				}
// 			}, intervalTime);
// 		};

// 		wait();
// 	});
// }