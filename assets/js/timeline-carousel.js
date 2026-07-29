/*==================================
* My Path — @tgoliveira/horizontal-carousel mount
*
* This site has no build step, so React and the carousel come in as ES
* modules resolved by the import map in index.html, and the tree is written
* with React.createElement instead of JSX.
*
* The carousel package styles itself with Tailwind utilities that this site
* does not ship. Its critical layout (overflow, flex, slide width) is set
* inline by the package, so it works regardless; the visible styling lives in
* style.css under "My Path carousel", built on the site's own palette.
==================================== */

import { TIMELINE_ITEMS } from "./timeline-data.js";

const MOUNT_ID = "timeline-carousel";

const ARROW_LABELS = {
	pt: { prev: "Ver cards anteriores", next: "Ver próximos cards" },
	en: { prev: "Show previous cards", next: "Show next cards" }
};

// Two cards side by side on desktop, one below 992px — the same breakpoint
// Bootstrap uses elsewhere in this template. Two rather than three so each
// card is wide enough to read at the same size as the rest of the site.
const VISIBLE_LG = 2;
const VISIBLE_SM = 1;
const BREAKPOINT_PX = 992;

function readLang() {
	return document.documentElement.lang === "pt" ? "pt" : "en";
}

function mountNode() {
	return document.getElementById(MOUNT_ID);
}

/*=========== Carousel ===========*/

async function renderCarousel() {
	const [reactModule, { createRoot }, carousel] = await Promise.all([
		import("react"),
		import("react-dom/client"),
		import("@tgoliveira/horizontal-carousel")
	]);

	// esm.sh may expose React as named exports, as a default, or both.
	const React = reactModule.createElement ? reactModule : reactModule.default;
	const { useEffect, useRef, useState } = React;
	const { HorizontalCarousel, useCarouselVisibleCount } = carousel;
	const h = React.createElement;

	// Stays in sync with the PT/EN button without knowing it exists: the
	// toggle sets <html lang>, and this watches that attribute.
	function useDocumentLang() {
		const [lang, setLang] = useState(readLang);
		useEffect(function () {
			const observer = new MutationObserver(function () {
				setLang(readLang());
			});
			observer.observe(document.documentElement, {
				attributes: true,
				attributeFilter: ["lang"]
			});
			return function () {
				observer.disconnect();
			};
		}, []);
		return lang;
	}

	// The package renders its arrows as "‹" and "›" with Tailwind classes only,
	// so style.css needs a stable hook to tell them apart.
	//
	// A DOM observer rather than a render effect: each arrow mounts and unmounts
	// as the offset reaches either end, and that is the carousel's own internal
	// state — it does not re-render this component, so an effect here would
	// never see the arrow appear.
	function useTaggedArrows(scopeRef) {
		useEffect(function () {
			const scope = scopeRef.current;
			if (!scope) return;

			const tagArrows = function () {
				scope.querySelectorAll(".timeline-carousel > button").forEach(function (button) {
					const isPrev = button.textContent.trim() === "‹";
					button.setAttribute("data-arrow", isPrev ? "prev" : "next");
				});
			};

			tagArrows();

			// Only childList is observed, so setting the attribute cannot
			// retrigger this.
			const observer = new MutationObserver(tagArrows);
			observer.observe(scope, { childList: true, subtree: true });
			return function () {
				observer.disconnect();
			};
		}, []);
	}

	function TimelineCarousel() {
		const lang = useDocumentLang();
		const visibleCount = useCarouselVisibleCount(VISIBLE_LG, VISIBLE_SM, BREAKPOINT_PX);
		const scopeRef = useRef(null);

		useTaggedArrows(scopeRef);

		return h(
			"div",
			{ ref: scopeRef, className: "timeline-carousel-scope" },
			h(HorizontalCarousel, {
				items: TIMELINE_ITEMS,
				visibleCount: visibleCount,
				getItemKey: function (item) {
					return item.id;
				},
				className: "timeline-carousel",
				slideClassName: "timeline-slide",
				prevArrowLabel: ARROW_LABELS[lang].prev,
				nextArrowLabel: ARROW_LABELS[lang].next,
				renderSlide: function (item) {
					return h(
						"article",
						{ className: "timeline-item" },
						h("h3", null, item.title[lang]),
						h("p", null, item.body[lang]),
						h("span", null, item.tags[lang])
					);
				}
			})
		);
	}

	createRoot(mountNode()).render(h(TimelineCarousel));
}

/*=========== Fallback ===========*/

// React and the carousel come from a CDN; the content does not. If those
// modules fail to load, build the same cards with plain DOM so My Path is
// never an empty section.
function renderFallback() {
	const mount = mountNode();
	if (!mount) return;

	const lang = readLang();
	const track = document.createElement("div");
	track.className = "timeline-fallback";

	TIMELINE_ITEMS.forEach(function (item) {
		const card = document.createElement("article");
		card.className = "timeline-item";
		card.setAttribute("data-carousel-slide", item.id);

		const title = document.createElement("h3");
		title.textContent = item.title[lang];

		const body = document.createElement("p");
		body.textContent = item.body[lang];

		const tags = document.createElement("span");
		tags.textContent = item.tags[lang];

		card.append(title, body, tags);
		track.append(card);
	});

	mount.replaceChildren(track);
}

function startFallback(reason) {
	renderFallback();

	// The PT/EN button still has to work without React.
	new MutationObserver(function () {
		renderFallback();
	}).observe(document.documentElement, {
		attributes: true,
		attributeFilter: ["lang"]
	});

	if (typeof window.gtag === "function") {
		window.gtag("event", "exception", {
			description: String("carousel load failed: " + reason).slice(0, 99),
			fatal: false
		});
	}
}

try {
	await renderCarousel();
} catch (error) {
	startFallback(error && error.message ? error.message : error);
}
