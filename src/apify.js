import { ApifyClient } from 'apify-client';
var config = require('./config')


// Client initialization with the API token
const client = new ApifyClient({
    token: config.apiFyKey,
});

// Starts an Actor and waits for it to finish
const { defaultDatasetId } = await client.actor('username/actor-name').call();

// Lists items from the Actor's dataset
const { items } = await client.dataset(defaultDatasetId).listItems();

// Runs an Actor with an input and waits for it to finish.
const { defaultDatasetId } = await client.actor('username/actor-name').call({
    some: 'input',
});

// Lists items from the Actor's dataset.
const { items } = await client.dataset('dataset-id').listItems();

from open ai:
const { Actor } = require('apify');
const puppeteer = require('puppeteer');

Actor.main(async () => {
    const input = await Actor.getInput();
    const { searchQuery, location } = input;

    const browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();
    const url = `https://www.indeed.com/jobs?q=${encodeURIComponent(searchQuery)}&l=${encodeURIComponent(location)}`;

    await page.goto(url, { waitUntil: 'domcontentloaded' });

    const jobs = await page.$$eval('.job_seen_beacon', nodes =>
        nodes.map(job => ({
            title: job.querySelector('h2 span')?.innerText.trim(),
            company: job.querySelector('.companyName')?.innerText.trim(),
            location: job.querySelector('.companyLocation')?.innerText.trim(),
            link: job.querySelector('a')?.href
        }))
    );

    await Actor.pushData(jobs);
    await browser.close();
});

{
  "title": "Indeed Scraper",
  "type": "object",
  "schemaVersion": 1,
  "properties": {
    "searchQuery": {
      "title": "Search Query",
      "type": "string",
      "description": "The job title or keyword to search for."
    },
    "location": {
      "title": "Location",
      "type": "string",
      "description": "City, state, or zip code."
    }
  },
  "required": ["searchQuery", "location"]
}

{
  "searchQuery": "Python Developer",
  "location": "Austin, TX"
}




misceres/indeed-scraper


{
  "position": "web developer",         // **Required**: job title or keywords
  "country": "US",                     // 2-letter country code (e.g., "US", "CA")
  "location": "San Francisco",         // city or region name
  "maxItems": 50,                      // Maximum number of job postings to scrape
  "maxConcurrency": 5,                 // Number of pages fetched in parallel
  "saveOnlyUniqueItems": true,        // Filters out duplicate job listings
  "startUrls": [                       // Alternative custom URLs to scrape
    { "url": "https://www.indeed.com/jobs?q=designer&l=NYC" }
  ],
  "parseCompanyDetails": false         // Whether to scrape extra company info
}

{
  "position": "web developer",
  "country": "US",
  "location": "San Francisco",
  "maxItems": 5,
  "maxConcurrency": 5,
  "saveOnlyUniqueItems": true,
  "parseCompanyDetails": false         // Whether to scrape extra company info
}

{
  "position": "data analyst",
  "country": "US",
  "location": "New York",
  "webhooks": [
    {
      "eventType": "ACTOR.RUN.SUCCEEDED",
      "requestUrl": "https://yourdomain.com/webhook-endpoint",
      "payloadTemplate": "{ \"runId\": \"{{runId}}\", \"status\": \"{{status}}\" }"
    }
  ]
}

{
  "position": "web developer",
  "country": "US",
  "location": "San Francisco",
  "maxItems": 5,
  "maxConcurrency": 5,
  "saveOnlyUniqueItems": true,
  "parseCompanyDetails": false         // Whether to scrape extra company info
}

  "webhooks": [
    {
      "eventType": "ACTOR.RUN.SUCCEEDED",
      "requestUrl": "http://sidehsl.com:3203/apify",
    }

{
  "position": "web developer",
  "country": "US",
  "location": "San Francisco",
  "maxItems": 5,
  "maxConcurrency": 5,
  "saveOnlyUniqueItems": true,
  "parseCompanyDetails": false,
  "webhooks": [
    {
      "eventType": "ACTOR.RUN.SUCCEEDED",
      "requestUrl": "http://sidehsl.com:3203/apify"
    }
  ]
}

returned:
{
    "data": {
        "id": "0cO3NtuO02vaIQqRH",
        "actId": "hMvNSpz3JnHgl5jkh",
        "userId": "h7YCEcAk3FLRgXEqN",
        "startedAt": "2025-06-24T20:31:38.866Z",
        "finishedAt": null,
        "status": "READY",
        "meta": {
            "origin": "API",
            "userAgent": ""
        },
        "stats": {
            "inputBodyLen": 186,
            "migrationCount": 0,
            "rebootCount": 0,
            "restartCount": 0,
            "resurrectCount": 0,
            "computeUnits": 0
        },
        "options": {
            "build": "latest",
            "timeoutSecs": 604800,
            "memoryMbytes": 4096,
            "maxItems": 897,
            "diskMbytes": 8192
        },
        "buildId": "KDuhsvd8PLi4xL10p",
        "defaultKeyValueStoreId": "dCFp8m80omrQfxmHK",
        "defaultDatasetId": "680S2UOeYOuG2LHN3",
        "defaultRequestQueueId": "YPwWTZKixpktBO1Jx",
        "pricingInfo": {
            "pricingModel": "PRICE_PER_DATASET_ITEM",
            "pricePerUnitUsd": 0.005,
            "apifyMarginPercentage": 0,
            "createdAt": "2023-03-14T14:50:38.821Z",
            "startedAt": "2023-03-14T14:50:38.821Z",
            "unitName": "result"
        },
        "platformUsageBillingModel": "DEVELOPER",
        "generalAccess": "FOLLOW_USER_SETTING",
        "buildNumber": "0.0.72",
        "containerUrl": "https://0dqkikkezd0p.runs.apify.net"
    }
}

to get the results:
https://api.apify.com/v2/datasets/680S2UOeYOuG2LHN3/items?format=json













