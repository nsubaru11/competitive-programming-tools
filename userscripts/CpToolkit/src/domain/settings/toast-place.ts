import {normalizeOptions, option, type OptionValues} from "./option";

/** 画面内の通知の全体の設定を保存する ID。機能の一覧には出さない。 */
export const TOAST_SETTINGS_ID = "toast";

const PLACES = [
	{value: "top-left", label: "toast.topLeft"},
	{value: "top-right", label: "toast.topRight"},
	{value: "bottom-left", label: "toast.bottomLeft"},
	{value: "bottom-right", label: "toast.bottomRight"},
	{value: "off", label: "toast.off"},
] as const;

type ToastPlace = (typeof PLACES)[number]["value"];

const SIZES = [
	{value: "small", label: "toast.small"},
	{value: "normal", label: "toast.normal"},
	{value: "large", label: "toast.large"},
] as const;

type ToastSize = (typeof SIZES)[number]["value"];

/** 全体の設定。 */
const toastPlaceOption = option.select<ToastPlace, (typeof PLACES)[number]["label"] | "toast.place">("top-left", "toast.place", PLACES);

/** 通知を出す機能ごとの設定。既定では全体の設定に従う。 */
export const featureToastPlaceOption = option.select<ToastPlace | "inherit", (typeof PLACES)[number]["label"] | "toast.place" | "toast.inherit">(
	"inherit",
	"toast.place",
	[{value: "inherit", label: "toast.inherit"}, ...PLACES],
);

/** サイトの通知を置き換える機能の位置。off は置き換えないことを表し、サイトの通知がそのまま出る。 */
export const replacedToastPlaceOption = option.select<ToastPlace | "inherit", (typeof PLACES)[number]["label"] | "toast.place" | "toast.inherit" | "toast.keepSite">(
	"inherit",
	"toast.place",
	[{value: "inherit", label: "toast.inherit"}, ...PLACES.filter(({value}) => value !== "off"), {value: "off", label: "toast.keepSite"}],
);

/** 通知を出す機能ごとのサイズ。既定では全体の設定に従う。 */
export const featureToastSizeOption = option.select<ToastSize | "inherit", (typeof SIZES)[number]["label"] | "toast.size" | "toast.inherit">(
	"inherit",
	"toast.size",
	[{value: "inherit", label: "toast.inherit"}, ...SIZES],
);

export const toastSettingsOptions = {
	place: toastPlaceOption,
	size: option.select<ToastSize, (typeof SIZES)[number]["label"] | "toast.size">("normal", "toast.size", SIZES),
	// 既定は5秒。ui の通知（toast.ts）の、設定を受け取る前の値と同じにする
	durationSeconds: option.number(5, "toast.duration", {min: 1, max: 60, integer: true}),
	successSound: option.boolean(false, "toast.successSound"),
	errorSound: option.boolean(false, "toast.errorSound"),
};

/** 保存した全体の設定を読む。未保存や不正な値は既定値にする。 */
export function readToastSettings(stored: unknown): OptionValues<typeof toastSettingsOptions> {
	return normalizeOptions(toastSettingsOptions, stored);
}
