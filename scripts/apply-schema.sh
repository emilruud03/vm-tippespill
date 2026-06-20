#!/bin/bash

# This script helps you apply the database schema to Supabase

echo "╔════════════════════════════════════════════════════════════════╗"
echo "║          Supabase Schema Application Instructions              ║"
echo "╚════════════════════════════════════════════════════════════════╝"
echo ""
echo "1. Open your Supabase project:"
echo "   👉 https://app.supabase.com/project/aqlvvgbwcsqmprgkvobf/sql/new"
echo ""
echo "2. Copy the entire contents of supabase/schema.sql (shown below)"
echo ""
echo "3. Paste the contents into the Supabase SQL editor"
echo ""
echo "4. Click 'Run' to execute the schema"
echo ""
echo "5. Return here and run: npm run seed"
echo ""
echo "════════════════════════════════════════════════════════════════"
echo "SQL Schema to execute:"
echo "════════════════════════════════════════════════════════════════"
echo ""
cat supabase/schema.sql
echo ""
echo "════════════════════════════════════════════════════════════════"
