/*==================================
* Google Analytics 4 - custom event layer
* Property: G-K6S4FL1T02
*
* The base gtag.js snippet lives in the <head> of index.html and handles
* page_view plus GA4 Enhanced Measurement. This file adds the site-specific
* events on top of it.
*
* Add ?ga_debug=1 to the URL to mirror every event to the console.
==================================== */

(function () {
	"use strict";

	/*=========== TABLE OF CONTENTS ===========
	1. Helpers
	2. Language toggle
	3. Section views
	4. Vertical scroll depth
	5. Timeline (horizontal scroll + item views + engagement)
	6. Link clicks (nav, download, outbound, contact)
	7. Scroll to top
	8. Time on page
	9. Engagement summary on exit
	10. JavaScript errors
	======================================*/

	// 1. Helpers

		var DEBUG = /[?&]ga_debug=1/.test(window.location.search);

		function track(name, params) {
			params = params || {};
			if (!params.page_language) { params.page_language = currentLang(); }
			// gtag is missing when an ad blocker strips googletagmanager.com.
			if (typeof window.gtag !== "function") {
				if (DEBUG) { console.log("[GA4 blocked]", name, params); }
				return;
			}
			window.gtag("event", name, params);
			if (DEBUG) { console.log("[GA4]", name, params); }
		}

		// GA4 truncates parameter values at 100 characters.
		function clean(text, max) {
			if (!text) { return ""; }
			var value = String(text).replace(/\s+/g, " ").trim();
			max = max || 100;
			return value.length > max ? value.slice(0, max - 1) + "…" : value;
		}

		// Reads only the language block currently on screen, so reports show
		// the label the visitor actually saw.
		function visibleText(el) {
			if (!el) { return ""; }
			var active = el.querySelector(".lang-block.active");
			return clean(active ? active.textContent : el.textContent);
		}

		function currentLang() {
			return document.documentElement.lang || "en";
		}

		var observed = {};
		var pendingViews = new WeakSet();

		// Fires a callback the first time an element enters the viewport.
		// Handles clipping by scroll containers, so it also covers the
		// horizontally scrolling timeline.
		function onFirstView(el, key, callback) {
			if (!el || !("IntersectionObserver" in window) || observed[key] || pendingViews.has(el)) { return; }
			pendingViews.add(el);
			// Tall sections need a viewport-relative threshold on small screens.
			var height = Math.max(1, el.getBoundingClientRect().height);
			var threshold = 0.4 * Math.min(1, window.innerHeight / height);
			var observer = new IntersectionObserver(function (entries) {
				entries.forEach(function (entry) {
					if (entry.isIntersecting && entry.intersectionRatio >= threshold && !observed[key]) {
						observed[key] = true;
						observer.disconnect();
						callback();
					}
				});
			}, { threshold: threshold });
			observer.observe(el);
		}

	// 2. Language toggle

		// Called from the delegated click handler in section 6. jquery.sticky
		// clones the header, so a listener bound straight to the button is
		// thrown away with the original node — everything in the header has to
		// be tracked by delegation from document.
		//
		// The button carries an inline onclick="toggleLang()" that runs first;
		// the deferred read picks up the already-switched state.
		function trackLanguageToggle() {
			var from = currentLang();
			window.setTimeout(function () {
				var to = currentLang();
				if (from === to) { return; }
				track("language_change", {
					from_language: from,
					to_language: to
				});
				if (typeof window.gtag === "function") {
					window.gtag("set", "user_properties", {
						preferred_language: to
					});
				}
			}, 0);
		}

	// 3. Section views

		var SECTIONS = {
			"welcome-hero": "hero",
			"about": "about",
			"timeline": "timeline",
			"footer-copyright": "footer"
		};

		Object.keys(SECTIONS).forEach(function (id) {
			var section = document.getElementById(id);
			onFirstView(section, "section:" + id, function () {
				track("section_view", {
					section_name: SECTIONS[id],
					page_language: currentLang()
				});
			});
		});

	// 4. Vertical scroll depth

		// Enhanced Measurement only reports 90%; these fill in the curve.
		var depthMilestones = [25, 50, 75, 100];
		var depthSent = {};
		var maxDepth = 0;

		function readScrollDepth() {
			var doc = document.documentElement;
			var scrollable = doc.scrollHeight - window.innerHeight;
			if (scrollable <= 0) { return; }
			var percent = Math.min(100, Math.round((window.pageYOffset / scrollable) * 100));
			if (percent > maxDepth) { maxDepth = percent; }
			depthMilestones.forEach(function (milestone) {
				if (percent >= milestone && !depthSent[milestone]) {
					depthSent[milestone] = true;
					track("scroll_depth", { percent_scrolled: milestone });
				}
			});
		}

	// 5. Timeline carousel (item views, engagement, navigation)

		// The cards are rendered by @tgoliveira/horizontal-carousel, so they
		// appear after this script runs and are rebuilt on a language switch.
		// Nothing here may hold a reference to an individual card: views are
		// re-scanned as slides appear, and interaction is delegated.
		// Count the restored career milestones dynamically, including future changes.
		var TOTAL_ITEMS = 0;
		var maxTimelineDepth = 0;
		var maxItemSeen = 0;

		// The package writes the item key onto each slide, which is the year
		// range and therefore identical in PT and EN.
		function slideOf(node) {
			return node && node.closest ? node.closest("[data-carousel-slide]") : null;
		}

		function slideId(slide) {
			return clean(slide.getAttribute("data-carousel-slide"), 40);
		}

		function slidePosition(slide) {
			var siblings = slide.parentNode
				? slide.parentNode.querySelectorAll("[data-carousel-slide]")
				: [];
			return Array.prototype.indexOf.call(siblings, slide) + 1;
		}

		function slideTitle(slide) {
			return visibleText(slide.querySelector("h3"));
		}

		// Slides scrolled out of view are clipped by the carousel viewport, so a
		// viewport-rooted observer reports exactly the cards actually on screen.
		function scanSlides() {
			document.querySelectorAll("[data-carousel-slide]").forEach(function (slide) {
				var id = slideId(slide);
				onFirstView(slide, "timeline-item:" + id, function () {
					var position = slidePosition(slide);
					if (position > maxItemSeen) {
						maxItemSeen = position;
						// Reach through the timeline, now that there is no
						// scrollLeft to measure.
						TOTAL_ITEMS = document.querySelectorAll('#timeline-carousel [data-carousel-slide]').length;
						maxTimelineDepth = TOTAL_ITEMS ? Math.min(100, Math.round((maxItemSeen / TOTAL_ITEMS) * 100)) : 0;
					}
					track("timeline_item_view", {
						item_id: id,
						item_position: position,
						item_title: slideTitle(slide),
						page_language: currentLang()
					});
				});
			});
		}

		var carouselMount = document.getElementById("timeline-carousel");
		if (carouselMount) {
			new MutationObserver(scanSlides).observe(carouselMount, {
				childList: true,
				subtree: true
			});
			scanSlides();
		}

		// A deliberate pause on one card is the strongest signal of interest this
		// page can offer. mouseover is used because it bubbles, unlike mouseenter,
		// which is what makes delegation possible here.
		var dwellTimer = null;
		var dwellSlideId = null;
		var dwellSent = {};

		function cancelDwell() {
			if (dwellTimer) {
				window.clearTimeout(dwellTimer);
				dwellTimer = null;
			}
			dwellSlideId = null;
		}

		document.addEventListener("mouseover", function (event) {
			var slide = slideOf(event.target);
			if (!slide) {
				cancelDwell();
				return;
			}

			var id = slideId(slide);
			if (id === dwellSlideId || dwellSent[id]) { return; }

			cancelDwell();
			dwellSlideId = id;
			dwellTimer = window.setTimeout(function () {
				dwellTimer = null;
				dwellSent[id] = true;
				track("timeline_item_engage", {
					item_id: id,
					item_position: slidePosition(slide),
					item_title: slideTitle(slide),
					engagement_type: "dwell"
				});
			}, 2000);
		});

	// 6. Link clicks (nav, download, outbound, contact)

		var DOWNLOAD_EXT = /\.(pdf|docx?|xlsx?|pptx?|zip|rar|csv|txt|mp4|mp3)$/i;

		// Capture phase, because jQuery calls preventDefault() on the smooth-scroll
		// menu links before the event would reach a bubbling listener.
		document.addEventListener("click", function (event) {
			if (!event.target || !event.target.closest) { return; }

			if (event.target.closest("#lang-btn, .lang-toggle-btn")) {
				trackLanguageToggle();
				return;
			}

			if (event.target.closest(".return-to-top")) {
				track("scroll_to_top", { percent_scrolled: maxDepth });
				return;
			}

			// Carousel arrows, tagged by direction in timeline-carousel.js.
			var arrow = event.target.closest("[data-arrow]");
			if (arrow) {
				track("timeline_navigate", {
					direction: arrow.getAttribute("data-arrow"),
					page_language: currentLang()
				});
				return;
			}

			var slide = slideOf(event.target);
			if (slide) {
				track("timeline_item_engage", {
					item_id: slideId(slide),
					item_position: slidePosition(slide),
					item_title: slideTitle(slide),
					engagement_type: "click"
				});
				return;
			}

			var link = event.target.closest("a");
			if (!link) { return; }

			var href = link.getAttribute("href") || "";
			var label = visibleText(link) || clean(link.getAttribute("aria-label"));

			// In-page navigation (the [My Digital Lab] menu item).
			if (href.charAt(0) === "#" && href.length > 1) {
				track("nav_click", {
					link_text: label,
					link_target: clean(href, 40),
					page_language: currentLang()
				});
				return;
			}

			if (/^mailto:/i.test(href)) {
				track("contact_click", { contact_method: "email" });
				return;
			}

			if (/^tel:/i.test(href)) {
				track("contact_click", { contact_method: "phone" });
				return;
			}

			if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)/i.test(href)) {
				track("contact_click", { contact_method: "whatsapp" });
				return;
			}

			// Resumes and other assets under assets/download/.
			if (DOWNLOAD_EXT.test(href.split("?")[0])) {
				var file = href.split("?")[0].split("/").pop();
				track("asset_download_click", {
					file_name: clean(file, 100),
					file_extension: (file.split(".").pop() || "").toLowerCase(),
					link_text: label,
					page_language: currentLang()
				});
				return;
			}

			// Outbound: LinkedIn and friends, whenever they get added.
			if (/^https?:\/\//i.test(href) && link.hostname && link.hostname !== window.location.hostname) {
				track("outbound_link_click", {
					link_url: clean(link.origin + link.pathname, 100),
					link_domain: clean(link.hostname, 100),
					link_text: label,
					outbound: true
				});
			}
		}, true);

	// 7. Scroll to top — see the delegated handler in section 6

	// 8. Time on page

		// Counts only time the tab is actually visible, so a page left open in
		// a background tab does not inflate the numbers.
		var TIME_MILESTONES = [15, 30, 60, 120, 300];
		var engagedSeconds = 0;
		var timeSent = {};

		window.setInterval(function () {
			if (document.visibilityState !== "visible") { return; }
			engagedSeconds += 1;
			TIME_MILESTONES.forEach(function (milestone) {
				if (engagedSeconds >= milestone && !timeSent[milestone]) {
					timeSent[milestone] = true;
					track("time_on_page", { engaged_seconds: milestone });
				}
			});
		}, 1000);

	// 9. Engagement summary on exit

		// One row per visit tying together how far they read, how much of the
		// timeline they explored, and how long they stayed.
		var summarySent = false;

		function sendSummary() {
			if (summarySent) { return; }
			summarySent = true;
			track("page_engagement", {
				engaged_seconds: engagedSeconds,
				percent_scrolled: maxDepth,
				timeline_percent_scrolled: maxTimelineDepth,
				page_language: currentLang()
			});
		}

		document.addEventListener("visibilitychange", function () {
			if (document.visibilityState === "hidden") { sendSummary(); }
		});
		window.addEventListener("pagehide", sendSummary);

	// 10. JavaScript errors

		window.addEventListener("error", function (event) {
			track("exception", {
				description: "javascript_error",
				fatal: false
			});
		});

		window.addEventListener("unhandledrejection", function (event) {
			track("exception", {
				description: "unhandled_rejection",
				fatal: false
			});
		});

	// Shared throttle + scroll wiring

		function throttle(fn, wait) {
			var last = 0;
			var timer = null;
			return function () {
				var now = Date.now();
				var remaining = wait - (now - last);
				if (remaining <= 0) {
					last = now;
					fn();
				} else if (!timer) {
					timer = window.setTimeout(function () {
						timer = null;
						last = Date.now();
						fn();
					}, remaining);
				}
			};
		}

		window.addEventListener("scroll", throttle(readScrollDepth, 250), { passive: true });

		// The carousel re-renders on resize when visibleCount changes, which
		// brings new slides on screen.
		window.addEventListener("resize", throttle(scanSlides, 500));

		// Short pages and deep links can already be at a milestone on load.
		readScrollDepth();

		if (DEBUG) {
			console.log("[GA4] event layer ready — G-K6S4FL1T02");
		}
})();
