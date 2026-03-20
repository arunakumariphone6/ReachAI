/**
 * ReachAI – LinkedIn Profile Scraper
 * Copyright (c) 2026 Aruankumar Tavva. All rights reserved.
 */
window.ReachAIScraper = (function () {
  'use strict';

  function firstText(selectors, root) {
    root = root || document;
    for (var i = 0; i < selectors.length; i++) {
      var el = root.querySelector(selectors[i]);
      if (el) {
        var t = el.textContent.trim();
        if (t) return t;
      }
    }
    return '';
  }

  /* ── NAME ── */
  function scrapeName() {
    // Strategy 1: Known class-based selectors on full document
    var byClass = firstText([
      'h1.text-heading-xlarge',
      'h1.inline.t-24.v-align-middle.break-words',
      '.pv-top-card h1',
      '.pv-text-details__left-panel h1',
      '.ph5 h1',
      '.mt2 h1',
      'section.artdeco-card h1',
      '.top-card-layout__title',
      '[data-anonymize="person-name"]'
    ]);
    if (byClass) return byClass;

    // Strategy 2: Scan ALL h1s in the document, pick the best one
    var h1s = document.querySelectorAll('h1');
    for (var i = 0; i < h1s.length; i++) {
      var t = h1s[i].textContent.trim();
      if (t && t.length >= 2 && t.length < 120) {
        // Skip if it's clearly a navigation/branding element
        var lower = t.toLowerCase();
        if (lower === 'linkedin' || lower.includes('sign in') || lower.includes('join now')) continue;
        return t;
      }
    }

    // Strategy 3: Parse from document.title — always available
    // Format: "Name - Headline | LinkedIn" or "(N) Name - Headline | LinkedIn"
    var title = document.title || '';
    title = title.replace(/^\(\d+\)\s*/, ''); // strip notification count
    var pipeIdx = title.lastIndexOf('|');
    if (pipeIdx > 0) title = title.substring(0, pipeIdx).trim();
    var dashIdx = title.indexOf(' - ');
    if (dashIdx > 0) {
      return title.substring(0, dashIdx).trim();
    }
    if (title && title !== 'LinkedIn') return title;

    // Strategy 4: og:title meta tag
    var ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) {
      var content = (ogTitle.getAttribute('content') || '').trim();
      var d = content.indexOf(' - ');
      if (d > 0) return content.substring(0, d).trim();
      if (content) return content;
    }

    return '';
  }

  /* ── HEADLINE ── */
  function scrapeHeadline() {
    // Strategy 1: Known selectors
    var hl = firstText([
      '.text-body-medium.break-words',
      '.pv-top-card--list .text-body-medium',
      '.ph5 .text-body-medium',
      '.pv-text-details__left-panel .text-body-medium',
      '.top-card-layout__headline',
      'div.mt2 div.text-body-medium',
      '[data-anonymize="headline"]'
    ]);
    if (hl) return hl;

    // Strategy 2: First sibling after h1
    var h1 = document.querySelector('h1');
    if (h1) {
      var parent = h1.parentElement;
      if (parent) {
        var children = parent.children;
        var foundH1 = false;
        for (var i = 0; i < children.length; i++) {
          if (children[i] === h1) { foundH1 = true; continue; }
          if (foundH1) {
            var t = children[i].textContent.trim();
            if (t && t.length > 3 && t.length < 300) return t;
          }
        }
      }
      // Also try parent's next sibling
      var nextParent = h1.parentElement && h1.parentElement.nextElementSibling;
      if (nextParent) {
        var t2 = nextParent.textContent.trim().split('\n')[0].trim();
        if (t2 && t2.length > 3 && t2.length < 300) return t2;
      }
    }

    // Strategy 3: Parse from document.title
    var title = (document.title || '').replace(/^\(\d+\)\s*/, '');
    var pipeIdx = title.lastIndexOf('|');
    if (pipeIdx > 0) title = title.substring(0, pipeIdx).trim();
    var dashIdx = title.indexOf(' - ');
    if (dashIdx > 0) {
      return title.substring(dashIdx + 3).trim();
    }

    return '';
  }

  /* ── CURRENT ROLE & COMPANY ── */
  function scrapeCurrentRoleAndCompany() {
    var headline = scrapeHeadline();
    var atMatch = headline.match(/(?:@|at)\s+(.+?)(?:\s*[|·]|$)/i);

    var expAnchors = document.querySelectorAll('#experience, [id*="experience"]');
    for (var a = 0; a < expAnchors.length; a++) {
      var section = expAnchors[a].closest('section') || expAnchors[a].parentElement;
      if (!section) continue;
      var items = section.querySelectorAll('li');
      for (var i = 0; i < items.length; i++) {
        var spans = items[i].querySelectorAll('span[aria-hidden="true"]');
        if (spans.length >= 2) {
          return {
            currentRole: spans[0].textContent.trim(),
            company: spans[1].textContent.trim()
          };
        }
      }
    }

    if (atMatch) {
      var role = headline.split(/@|at\s/i)[0].trim().replace(/[|·,]\s*$/, '');
      return { currentRole: role, company: atMatch[1].trim() };
    }

    return { currentRole: headline, company: '' };
  }

  /* ── ABOUT ── */
  function scrapeAbout() {
    var anchors = document.querySelectorAll('#about, [id*="about"]');
    for (var a = 0; a < anchors.length; a++) {
      var section = anchors[a].closest('section') || anchors[a].parentElement;
      if (!section) continue;
      var candidates = section.querySelectorAll(
        '.inline-show-more-text, ' +
        '.pv-shared-text-with-see-more span[aria-hidden="true"], ' +
        '.pv-shared-text-with-see-more span, ' +
        'span[aria-hidden="true"], ' +
        'div.display-flex span'
      );
      for (var i = 0; i < candidates.length; i++) {
        var t = candidates[i].textContent.trim();
        if (t && t.length > 20) return t.slice(0, 500);
      }
    }

    // Fallback: meta description
    var desc = document.querySelector('meta[name="description"]');
    if (desc) {
      var c = (desc.getAttribute('content') || '').trim();
      if (c.length > 30) return c.slice(0, 500);
    }

    return '';
  }

  /* ── EXPERIENCES ── */
  function scrapeExperiences(max) {
    max = max || 3;
    var results = [];

    var anchors = document.querySelectorAll('#experience, [id*="experience"]');
    for (var a = 0; a < anchors.length; a++) {
      var section = anchors[a].closest('section') || anchors[a].parentElement;
      if (!section) continue;

      var items = section.querySelectorAll('li');
      for (var i = 0; i < items.length; i++) {
        if (results.length >= max) break;
        var spans = items[i].querySelectorAll('span[aria-hidden="true"]');
        var parts = [];
        var seen = {};
        for (var s = 0; s < spans.length && parts.length < 4; s++) {
          var txt = spans[s].textContent.trim();
          if (txt && txt.length > 1 && !seen[txt]) {
            seen[txt] = true;
            parts.push(txt);
          }
        }
        if (parts.length) results.push(parts.join(' \u00B7 '));
      }
      if (results.length) break;
    }
    return results;
  }

  /* ── SKILLS ── */
  function scrapeSkills(max) {
    max = max || 5;
    var results = [];
    var seen = {};

    var anchors = document.querySelectorAll('#skills, [id*="skills"]');
    for (var a = 0; a < anchors.length; a++) {
      var section = anchors[a].closest('section') || anchors[a].parentElement;
      if (!section) continue;

      var items = section.querySelectorAll('span[aria-hidden="true"]');
      for (var i = 0; i < items.length; i++) {
        if (results.length >= max) break;
        var t = items[i].textContent.trim();
        if (t && t.length > 1 && t.length < 60 && !seen[t]) {
          seen[t] = true;
          results.push(t);
        }
      }
      if (results.length) break;
    }
    return results;
  }

  /* ── MAIN ── */
  function scrapeProfile() {
    var name = scrapeName();
    var headline = scrapeHeadline();
    var rc = scrapeCurrentRoleAndCompany();
    var about = scrapeAbout();
    var experiences = scrapeExperiences(3);
    var skills = scrapeSkills(5);
    var url = window.location.href.split('?')[0];

    return {
      name: name,
      headline: headline,
      currentRole: rc.currentRole,
      company: rc.company,
      about: about,
      experiences: experiences,
      skills: skills,
      url: url,
      scrapedAt: Date.now(),
      complete: !!name
    };
  }

  return { scrapeProfile: scrapeProfile };
})();
