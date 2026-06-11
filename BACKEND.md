# Costing Sheet — Spring Boot Backend Guide

This document is everything you need to build the backend in IntelliJ IDEA from scratch.

---

## 1. How the Frontend Talks to the Backend

```
Browser (Next.js)
      │
      │  fetch("/backend/entries")
      ▼
Next.js Dev Server  (next.config.ts rewrite rule)
      │
      │  http://localhost:8080/entries
      ▼
Spring Boot  ← you build this
```

The `next.config.ts` rewrites `/backend/*` → `http://localhost:8080/*`.
So your Spring Boot app only needs to listen on **port 8080** and expose routes under `/entries`.

---

## 2. Create the Project (Spring Initializr)

Open IntelliJ IDEA → **New Project** → **Spring Initializr**

| Setting | Value |
|---|---|
| Language | Java (17 or 21) |
| Type | Maven |
| Group | `com.nhq` |
| Artifact | `costing-backend` |
| Packaging | Jar |

**Dependencies to select:**

| Dependency | Why |
|---|---|
| Spring Web | REST controllers |
| Spring Data JPA | Database access |
| H2 Database | In-memory DB for development (swap for PostgreSQL later) |
| Lombok | Reduces boilerplate (`@Getter`, `@Setter`, etc.) |
| Validation | `@NotBlank`, `@NotNull` for request validation |

---

## 3. File Structure to Create

```
src/main/java/com/nhq/costingbackend/
├── CostingBackendApplication.java   ← auto-generated, leave it
├── config/
│   └── CorsConfig.java              ← allow requests from Next.js
├── entity/
│   ├── CostingEntry.java            ← main DB table
│   └── BomItem.java                 ← embedded sub-items (BOQ rows)
├── repository/
│   └── CostingEntryRepository.java
├── service/
│   └── CostingEntryService.java
└── controller/
    └── CostingEntryController.java
```

---

## 4. application.properties

`src/main/resources/application.properties`

```properties
# Server
server.port=8080

# H2 in-memory database (for development)
spring.datasource.url=jdbc:h2:mem:costingdb;DB_CLOSE_DELAY=-1
spring.datasource.driver-class-name=org.h2.Driver
spring.datasource.username=sa
spring.datasource.password=

# JPA
spring.jpa.database-platform=org.hibernate.dialect.H2Dialect
spring.jpa.hibernate.ddl-auto=create-drop
spring.jpa.show-sql=true

# H2 console (optional — view DB at http://localhost:8080/h2-console)
spring.h2.console.enabled=true
spring.h2.console.path=/h2-console
```

> **When you move to PostgreSQL later**, replace the H2 block with:
> ```properties
> spring.datasource.url=jdbc:postgresql://localhost:5432/costingdb
> spring.datasource.username=postgres
> spring.datasource.password=yourpassword
> spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect
> spring.jpa.hibernate.ddl-auto=update
> ```

---

## 5. BomItem.java (Embeddable)

`entity/BomItem.java`

```java
package com.nhq.costingbackend.entity;

import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Embeddable
@Data
@NoArgsConstructor
@AllArgsConstructor
public class BomItem {
    private int sl;
    private String description;
    private double qty;
    private double unitPrice;
    private double totalPrice;
}
```

---

## 6. CostingEntry.java (Main Entity)

`entity/CostingEntry.java`

```java
package com.nhq.costingbackend.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "costing_entry")
@Data
@NoArgsConstructor
public class CostingEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String savedAt;

    // ── Deal Information ─────────────────────────────────────────────────────
    private String poRefNo;
    private String poPlaceDate;
    private String oemRefNo;
    private String disti;
    private String principle;
    private String acManager;
    private String type;
    private String product;
    private String invoiceNo;
    private String clientName;

    // ── Revenue & Purchase ───────────────────────────────────────────────────
    private double saleValue;
    private String bomOemName;
    private String bomSolutionName;

    @ElementCollection
    @CollectionTable(
        name = "bom_items",
        joinColumns = @JoinColumn(name = "entry_id")
    )
    private List<BomItem> bomItems = new ArrayList<>();

    private double buyValueUSD;

    // ── Operating Expenses ───────────────────────────────────────────────────
    private double promoCommitment;
    private double promoDisti;
    private double amcService;
    private double installation;

    // ── Calculated / Derived Fields ──────────────────────────────────────────
    private double buyValueTaka;
    private double vatAmount;
    private double taxAmount;
    private double aitAmount;
    private double saleWithoutAllTax;
    private double aitForPurchases;
    private double netSaleValue;
    private double netCost;
    private double netMargin;
    private double netMarginPct;
}
```

> **Note:** The derived fields (`buyValueTaka`, `netMargin`, etc.) are calculated by the frontend and sent as part of the payload. The backend stores them as-is. If you want the backend to recalculate them, you can do so in the service layer using the same formulas.

---

## 7. CostingEntryRepository.java

`repository/CostingEntryRepository.java`

```java
package com.nhq.costingbackend.repository;

import com.nhq.costingbackend.entity.CostingEntry;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CostingEntryRepository extends JpaRepository<CostingEntry, Long> {
    // JpaRepository gives you findAll(), save(), deleteById() for free
}
```

---

## 8. CostingEntryService.java

`service/CostingEntryService.java`

```java
package com.nhq.costingbackend.service;

import com.nhq.costingbackend.entity.BomItem;
import com.nhq.costingbackend.entity.CostingEntry;
import com.nhq.costingbackend.repository.CostingEntryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CostingEntryService {

    private final CostingEntryRepository repository;

    public List<CostingEntry> getAll() {
        return repository.findAll();
    }

    public CostingEntry save(CostingEntry entry) {
        // id from frontend is a timestamp — let DB assign its own auto-increment id
        entry.setId(null);
        return repository.save(entry);
    }

    public void delete(Long id) {
        repository.deleteById(id);
    }
}
```

---

## 9. CostingEntryController.java

`controller/CostingEntryController.java`

```java
package com.nhq.costingbackend.controller;

import com.nhq.costingbackend.entity.CostingEntry;
import com.nhq.costingbackend.service.CostingEntryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/entries")
@RequiredArgsConstructor
public class CostingEntryController {

    private final CostingEntryService service;

    // GET /entries  →  used by frontend apiGetEntries()
    @GetMapping
    public List<CostingEntry> getAll() {
        return service.getAll();
    }

    // POST /entries  →  used by frontend apiSaveEntry()
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CostingEntry create(@RequestBody CostingEntry entry) {
        return service.save(entry);
    }

    // DELETE /entries/{id}  →  used by frontend apiDeleteEntry()
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
```

---

## 10. CorsConfig.java

This is **required** — without it the browser will block all responses.

`config/CorsConfig.java`

```java
package com.nhq.costingbackend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class CorsConfig {

    @Bean
    public WebMvcConfigurer corsConfigurer() {
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                registry.addMapping("/**")
                        .allowedOrigins("http://localhost:3000")  // Next.js dev server
                        .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                        .allowedHeaders("*");
            }
        };
    }
}
```

---

## 11. JSON Payload Reference

This is the exact JSON the frontend sends in `POST /entries`. Your Spring Boot `@RequestBody CostingEntry` must be able to deserialize all these fields.

```json
{
  "id": 1748937600000,
  "savedAt": "2026-06-03T10:00:00.000Z",
  "poRefNo": "PO-2024-001",
  "poPlaceDate": "2026-06-01",
  "oemRefNo": "OEM-001",
  "disti": "Ingram Micro",
  "principle": "Cisco",
  "acManager": "John Doe",
  "type": "Hardware",
  "product": "Cisco Catalyst 9300",
  "invoiceNo": "INV-001",
  "clientName": "BRAC Bank",
  "saleValue": 500000,
  "bomOemName": "Cisco",
  "bomSolutionName": "Network Refresh Phase 1",
  "bomItems": [
    {
      "sl": 1,
      "description": "Cisco Catalyst 9300 Switch",
      "qty": 2,
      "unitPrice": 1200.00,
      "totalPrice": 2400.00
    },
    {
      "sl": 2,
      "description": "SFP Module",
      "qty": 8,
      "unitPrice": 150.00,
      "totalPrice": 1200.00
    }
  ],
  "buyValueUSD": 3600.00,
  "promoCommitment": 5000,
  "promoDisti": 2000,
  "amcService": 10000,
  "installation": 8000,
  "buyValueTaka": 486000.00,
  "vatAmount": 50000.00,
  "taxAmount": 25000.00,
  "aitAmount": 15000.00,
  "saleWithoutAllTax": 435000.00,
  "aitForPurchases": 14580.00,
  "netSaleValue": 410000.00,
  "netCost": 511000.00,
  "netMargin": -101000.00,
  "netMarginPct": -24.63
}
```

**Response from `POST /entries`** (backend echoes the saved entry with its own auto-generated `id`):

```json
{
  "id": 1,
  "savedAt": "2026-06-03T10:00:00.000Z",
  ...same fields as above...
}
```

---

## 12. API Endpoints Summary

| Method | URL | Request Body | Response | Used by |
|---|---|---|---|---|
| `GET` | `/entries` | — | `CostingEntry[]` | Dashboard page |
| `POST` | `/entries` | `CostingEntry` (JSON) | Saved `CostingEntry` | Save button |
| `DELETE` | `/entries/{id}` | — | 204 No Content | Delete entry |

---

## 13. Running Everything Together

**Terminal 1 — Frontend:**
```
cd costing_sheet
npm run dev
```
Runs at `http://localhost:3000`

**IntelliJ IDEA — Backend:**
Click the green ▶ Run button on `CostingBackendApplication.java`.
Runs at `http://localhost:8080`

**Test the connection manually:**
```
curl http://localhost:8080/entries
```
Should return `[]` (empty list).

---

## 14. Common Errors and Fixes

| Error | Cause | Fix |
|---|---|---|
| `Connection refused` on Save | Spring Boot is not running | Start the backend first |
| `CORS error` in browser console | `CorsConfig.java` missing or wrong origin | Check `allowedOrigins` matches `http://localhost:3000` |
| `400 Bad Request` on POST | JSON field name mismatch | Make sure entity field names exactly match the JSON keys (camelCase) |
| `Table not found` | `ddl-auto` not set | Set `spring.jpa.hibernate.ddl-auto=create-drop` in dev |
| H2 console not loading | Console disabled | Set `spring.h2.console.enabled=true` |

---

## 15. Moving to PostgreSQL (Production)

1. Add PostgreSQL dependency to `pom.xml`:
```xml
<dependency>
    <groupId>org.postgresql</groupId>
    <artifactId>postgresql</artifactId>
    <scope>runtime</scope>
</dependency>
```

2. Remove the H2 dependency from `pom.xml`.

3. Create the database:
```sql
CREATE DATABASE costingdb;
```

4. Update `application.properties` with the PostgreSQL config shown in Section 4.

5. Change `ddl-auto` to `update` so tables persist between restarts.


