"use client"

import HomePageManagement from '../../../components/HomePageManagement'
import Footer from '../../../components/Footer'
import Breadcrumb from '../../../components/Breadcrumb'

export default function HomePageManagementPage() {
  return (
    <>
      <div className="homepage-management-page">
        <div className="box-heading homepage-management-heading">
          <div className="box-title">
            <h3 className="mb-5">Home Page Management</h3>
            <p className="font-sm color-text-paragraph-2 mb-0">Manage the candidate-facing content displayed across the public home page.</p>
          </div>
          <Breadcrumb
            items={[
              { label: 'Admin', href: '/admin/dashboard' },
              { label: 'Home Page Management' },
            ]}
          />
        </div>
        <HomePageManagement />
        <style jsx>{`.homepage-management-heading { margin-bottom: 24px; }`}</style>
      </div>
      <Footer />
    </>
  )
}
