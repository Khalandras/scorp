#!/usr/bin/env bash
# Affiche les URLs à coller dans le formulaire Google Safe Browsing (report_error).
set -euo pipefail
SITE="${1:-https://scorp.khalandras.eu}"
echo "Formulaire : https://safebrowsing.google.com/safebrowsing/report_error/"
echo ""
echo "URLs à signaler comme faux positif :"
echo "  ${SITE}/"
echo "  ${SITE}/login"
echo "  ${SITE}/api/auth/signin/discord"
echo ""
echo "Search Console : https://search.google.com/search-console"
